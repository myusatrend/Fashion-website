export interface Product {
  id: string
  name: string
  description: string | null
  price: number
  stock: number
  sizes: string[]
  is_active: boolean
  created_at: string
  updated_at: string
  images?: ProductImage[]
}

export interface ProductImage {
  id: string
  product_id: string
  image_url: string
  display_order: number
}

export interface Buyer {
  id: string
  mobile: string
  name: string | null
  email: string | null
  created_at: string
}

export interface BuyerAddress {
  id: string
  buyer_id: string
  full_name: string
  mobile: string
  address_line1: string
  address_line2: string | null
  city: string
  state: string | null
  postal_code: string
  country: string
  is_default: boolean
}

export interface Order {
  id: string
  order_number: string
  buyer_id: string | null
  buyer_mobile: string
  buyer_name: string
  shipping_address: {
    full_name: string
    mobile: string
    address_line1: string
    address_line2?: string
    city: string
    state?: string
    postal_code: string
    country: string
  }
  subtotal: number
  shipping_cost: number
  total: number
  status: "PENDING" | "CONFIRMED" | "PROCESSING" | "SHIPPED" | "DELIVERED" | "CANCELLED"
  payment_method: string | null
  payment_status: "PENDING" | "COMPLETED" | "FAILED"
  payment_reference: string | null
  notes: string | null
  created_at: string
  updated_at: string
  items?: OrderItem[]
}

export interface OrderItem {
  id: string
  order_id: string
  product_id: string
  product_name: string
  product_image: string | null
  size: string | null
  quantity: number
  price: number
}

export interface CartItem {
  product: Product
  size: string
  quantity: number
}
