"use server"

import { createClient } from "@/lib/supabase/server"
import type { Order, CartItem } from "@/lib/types"

export async function createOrder(
  cartItems: CartItem[],
  shippingAddress: Order["shipping_address"],
  buyerMobile: string,
  paymentMethod: string,
): Promise<{ success: boolean; orderId?: string; error?: string }> {
  const supabase = await createClient()

  // Calculate totals
  const subtotal = cartItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0)
  const shippingCost = 0 // Free shipping
  const total = subtotal + shippingCost

  // Find or create buyer
  let buyerId: string | null = null

  const { data: existingBuyer } = await supabase.from("buyers").select("id").eq("mobile", buyerMobile).single()

  if (existingBuyer) {
    buyerId = existingBuyer.id
  } else {
    const { data: newBuyer, error: buyerError } = await supabase
      .from("buyers")
      .insert({
        mobile: buyerMobile,
        name: shippingAddress.full_name,
      })
      .select("id")
      .single()

    if (newBuyer) {
      buyerId = newBuyer.id
    }
  }

  // Create order
  const { data: order, error: orderError } = await supabase
    .from("orders")
    .insert({
      buyer_id: buyerId,
      buyer_mobile: buyerMobile,
      buyer_name: shippingAddress.full_name,
      shipping_address: shippingAddress,
      subtotal,
      shipping_cost: shippingCost,
      total,
      status: "CONFIRMED",
      payment_method: paymentMethod,
      payment_status: "COMPLETED",
    })
    .select("id, order_number")
    .single()

  if (orderError || !order) {
    console.error("Error creating order:", orderError)
    return { success: false, error: "Failed to create order" }
  }

  // Create order items
  const orderItems = cartItems.map((item) => ({
    order_id: order.id,
    product_id: item.product.id,
    product_name: item.product.name,
    product_image: item.product.images?.[0]?.image_url || null,
    size: item.size,
    quantity: item.quantity,
    price: item.product.price,
  }))

  const { error: itemsError } = await supabase.from("order_items").insert(orderItems)

  if (itemsError) {
    console.error("Error creating order items:", itemsError)
  }

  // Update product stock
  for (const item of cartItems) {
    await supabase
      .from("products")
      .update({ stock: item.product.stock - item.quantity })
      .eq("id", item.product.id)
  }

  return { success: true, orderId: order.id }
}

export async function getOrdersByMobile(mobile: string): Promise<Order[]> {
  const supabase = await createClient()

  const { data: orders, error } = await supabase
    .from("orders")
    .select(`
      *,
      items:order_items(*)
    `)
    .eq("buyer_mobile", mobile)
    .order("created_at", { ascending: false })

  if (error) {
    console.error("Error fetching orders:", error)
    return []
  }

  return orders || []
}

export async function getOrder(id: string): Promise<Order | null> {
  const supabase = await createClient()

  const { data: order, error } = await supabase
    .from("orders")
    .select(`
      *,
      items:order_items(*)
    `)
    .eq("id", id)
    .single()

  if (error) {
    console.error("Error fetching order:", error)
    return null
  }

  return order
}
