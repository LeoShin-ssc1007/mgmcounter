export type MenuZone = 'counter' | 'concession';
export type OrderSource = 'kiosk' | 'counter' | 'concession';
export type OrderStatus = 'waiting_accept' | 'accepted' | 'completed' | 'cancelled';
export type TeamId = 'team1' | 'team2';
export type OrderTeam = TeamId | 'none';
export type AppMode = 'kiosk' | 'counter' | 'concession' | 'admin';

export interface MenuItem {
  id: string;
  name: string;
  zone: MenuZone;
  price: number;
  ticketCount: number;
  category: string;
  description: string;
  soldOut: boolean;
  sortOrder: number;
  createdAt?: number;
  updatedAt?: number;
}

export interface OrderItem {
  menuId: string;
  name: string;
  zone: MenuZone;
  price: number;
  ticketCount: number;
  qty: number;
}

export interface CartItem {
  menu: MenuItem;
  qty: number;
  cartKey?: string;
  optionSummary?: string;
}

export interface BoothOrder {
  id: string;
  orderNumber: number;
  source: OrderSource;
  status: OrderStatus;
  customerLabel: string;
  items: OrderItem[];
  hasCounter: boolean;
  hasConcession: boolean;
  totalAmount: number;
  totalTickets: number;
  team: OrderTeam;
  concessionReady: boolean;
  sentToConcession?: boolean;
  visitorCount?: number;
  createdAt: number;
  updatedAt: number;
}

export interface BoothStats {
  team1Tickets: number;
  team2Tickets: number;
  orderSeq: number;
  updatedAt: number;
}

export interface TicketLog {
  id: string;
  team: TeamId;
  delta: number;
  reason: string;
  source: 'order' | 'manual' | 'reset';
  orderNumber: number;
  createdAt: number;
}

export interface MenuInput {
  name: string;
  zone: MenuZone;
  price: number;
  ticketCount: number;
  category: string;
  description: string;
  soldOut?: boolean;
}

export interface TableState {
  tableNumber: 1 | 2 | 3 | 4 | 5;
  occupied: boolean;
  orderNumber: number;
  guestCount?: number;
  updatedAt: number;
}
