export type UserRole = "customer" | "restaurant_admin";

export type OrderStatus =
  | "Pending"
  | "Accepted"
  | "Preparing"
  | "Ready for Pickup"
  | "Delivered"
  | "Rejected";

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

export interface Restaurant {
  id: number;
  owner_id: number;
  name: string;
  description: string;
  location: string;
  contact_phone: string;
  menu_count?: number;
}

export interface Category {
  id: number;
  restaurant_id: number;
  name: string;
}

export interface MenuItem {
  id: number;
  restaurant_id: number;
  category_id: number | null;
  category_name?: string | null;
  name: string;
  description: string;
  price: string | number;
  is_available: boolean;
}

export interface CartItem {
  menuItem: MenuItem;
  quantity: number;
}

export interface OrderItem {
  id: number;
  order_id: number;
  menu_item_id: number | null;
  item_name_snapshot: string;
  unit_price: string | number;
  quantity: number;
  subtotal: string | number;
}

export interface Order {
  id: number;
  customer_id: number;
  restaurant_id: number;
  restaurant_name?: string;
  restaurant_location?: string;
  customer_name?: string;
  customer_email?: string;
  status: OrderStatus;
  total_amount: string | number;
  created_at: string;
  items: OrderItem[];
}

export interface AdminStats {
  totalOrders: number;
  pendingOrders: number;
  deliveredRevenue: number;
}
