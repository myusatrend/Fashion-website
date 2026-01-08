"use server"

import { createClient } from "@/lib/supabase/server"
import type { Product, Order } from "@/lib/types"
import { revalidatePath } from "next/cache"

export async function getAdminProducts(): Promise<Product[]> {
  const supabase = await createClient()

  const { data: products, error } = await supabase
    .from("products")
    .select(`
      *,
      images:product_images(*)
    `)
    .order("created_at", { ascending: false })

  if (error) {
    console.error("Error fetching products:", error)
    return []
  }

  return products || []
}

export async function createProduct(formData: {
  name: string
  description: string
  price: number
  stock: number
  sizes: string[]
  imageUrls: string[]
}): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient()

  const { data: product, error: productError } = await supabase
    .from("products")
    .insert({
      name: formData.name,
      description: formData.description,
      price: formData.price,
      stock: formData.stock,
      sizes: formData.sizes,
    })
    .select("id")
    .single()

  if (productError || !product) {
    console.error("Error creating product:", productError)
    return { success: false, error: "Failed to create product" }
  }

  // Add images
  if (formData.imageUrls.length > 0) {
    const images = formData.imageUrls.map((url, index) => ({
      product_id: product.id,
      image_url: url,
      display_order: index,
    }))

    await supabase.from("product_images").insert(images)
  }

  revalidatePath("/")
  revalidatePath("/admin")

  return { success: true }
}

export async function updateProduct(
  id: string,
  formData: {
    name: string
    description: string
    price: number
    stock: number
    sizes: string[]
    imageUrls: string[]
  },
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient()

  const { error: productError } = await supabase
    .from("products")
    .update({
      name: formData.name,
      description: formData.description,
      price: formData.price,
      stock: formData.stock,
      sizes: formData.sizes,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)

  if (productError) {
    console.error("Error updating product:", productError)
    return { success: false, error: "Failed to update product" }
  }

  // Delete old images and add new ones
  await supabase.from("product_images").delete().eq("product_id", id)

  if (formData.imageUrls.length > 0) {
    const images = formData.imageUrls.map((url, index) => ({
      product_id: id,
      image_url: url,
      display_order: index,
    }))

    await supabase.from("product_images").insert(images)
  }

  revalidatePath("/")
  revalidatePath("/admin")
  revalidatePath(`/product/${id}`)

  return { success: true }
}

export async function deleteProduct(id: string): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient()

  const { error } = await supabase.from("products").update({ is_active: false }).eq("id", id)

  if (error) {
    console.error("Error deleting product:", error)
    return { success: false, error: "Failed to delete product" }
  }

  revalidatePath("/")
  revalidatePath("/admin")

  return { success: true }
}

export async function getAdminOrders(): Promise<Order[]> {
  const supabase = await createClient()

  const { data: orders, error } = await supabase
    .from("orders")
    .select(`
      *,
      items:order_items(*)
    `)
    .order("created_at", { ascending: false })

  if (error) {
    console.error("Error fetching orders:", error)
    return []
  }

  return orders || []
}

export async function updateOrderStatus(
  orderId: string,
  status: Order["status"],
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient()

  const { error } = await supabase
    .from("orders")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", orderId)

  if (error) {
    console.error("Error updating order status:", error)
    return { success: false, error: "Failed to update order status" }
  }

  revalidatePath("/admin")

  return { success: true }
}

export async function getDashboardStats(): Promise<{
  totalProducts: number
  totalOrders: number
  totalRevenue: number
}> {
  const supabase = await createClient()

  const [productsResult, ordersResult] = await Promise.all([
    supabase.from("products").select("id", { count: "exact" }).eq("is_active", true),
    supabase.from("orders").select("id, total"),
  ])

  const totalProducts = productsResult.count || 0
  const totalOrders = ordersResult.data?.length || 0
  const totalRevenue = ordersResult.data?.reduce((sum, order) => sum + Number(order.total), 0) || 0

  return { totalProducts, totalOrders, totalRevenue }
}
