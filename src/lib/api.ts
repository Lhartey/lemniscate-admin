import axios, { AxiosInstance, AxiosResponse } from 'axios';

// API Configuration
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

// Create axios instance
const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
apiClient.interceptors.request.use(
  (config) => {
    const tokens = localStorage.getItem('auth_tokens');
    if (tokens) {
      try {
        const parsedTokens = JSON.parse(tokens);
        config.headers.Authorization = `Bearer ${parsedTokens.access_token}`;
      } catch (error) {
        console.error('Error parsing auth tokens:', error);
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Normalize user objects where the API now returns `role` as an object instead of a string.
// Extracts role.name → role (string) and role.privileges → privileges (array) for backward compat.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function normalizeUserInResponse(obj: any): any {
  if (obj === null || obj === undefined || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(normalizeUserInResponse);

  // Detect a user-like object: has `role` as an object with a `name` string
  if (obj.role && typeof obj.role === 'object' && typeof obj.role.name === 'string') {
    const roleObj = obj.role;
    obj.role = roleObj.name;
    if (roleObj.privileges && !obj.privileges) {
      obj.privileges = roleObj.privileges;
    }
  }

  // Handle paginated responses (e.g. { total, items: [...] })
  if (Array.isArray(obj.items)) {
    obj.items = obj.items.map(normalizeUserInResponse);
  }

  // Handle nested user references (e.g. banned_by)
  if (obj.banned_by && typeof obj.banned_by === 'object') {
    obj.banned_by = normalizeUserInResponse(obj.banned_by);
  }

  return obj;
}

// Response interceptor to handle token refresh and normalize user data
apiClient.interceptors.response.use(
  (response) => {
    response.data = normalizeUserInResponse(response.data);
    return response;
  },
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const tokens = localStorage.getItem('auth_tokens');
        if (tokens) {
          const parsedTokens = JSON.parse(tokens);
          const refreshResponse = await axios.post(
            `${API_BASE_URL}/auth/refresh`,
            {},
            {
              headers: {
                Authorization: `Bearer ${parsedTokens.refresh_token}`,
              },
            }
          );

          const newTokens = refreshResponse.data;
          localStorage.setItem('auth_tokens', JSON.stringify(newTokens));

          // Retry original request with new token
          originalRequest.headers.Authorization = `Bearer ${newTokens.access_token}`;
          return apiClient(originalRequest);
        }
      } catch (refreshError) {
        console.error('Token refresh failed:', refreshError);
        // Refresh failed, logout user
        localStorage.removeItem('auth_tokens');
        localStorage.removeItem('auth_user');
        window.location.href = '/signin';
      }
    }

    return Promise.reject(error);
  }
);

// Game Management API Types
export interface Game {
  id: number;
  name: string;
  draw_id: string;
  template_id: number;
  launched_from_config_id?: number;
  is_active: boolean;
  start_time: string;
  end_time: string;
  image_url: string;
  public_id: string;
  winning_numbers: number[];
  status: "scheduled" | "active" | "drawing" | "completed" | "cancelled" | "ended";
  template: GameTemplate;
}

// Game Template API Types (New endpoint structure)
export interface GameTemplate {
  id: number;
  name: string;
  description: string;
  game_type: "daily" | "weekly" | "monthly" | "special";
  ticket_price: number;
  winning_numbers_count: number;
  number_range: number;
  payout_structure: {
    [bet_type: string]: {
      payout_multiplier: number;
    };
  };
  image_url: string;
  created_at: string;
  updated_at: string;
}

export interface CreateGameTemplatePayload {
  name: string;
  description: string;
  game_type: "daily" | "weekly" | "monthly" | "special";
  ticket_price: number;
  winning_numbers_count: number;
  number_range: number;
  payout_structure: {
    [bet_type: string]: {
      payout_multiplier: number;
    };
  };
  image_url: string;
}

export interface CreateGamePayload {
  name: string;
  description: string;
  ticket_price: number;
  numbers_to_draw: number;
  number_range: number;
  payout_structure: {
    [bet_type: string]: {
      payout_multiplier: number;
    };
  };
  is_active: boolean;
  is_template: boolean;
  end_time?: string | null;
}

export interface UpdateGamePayload {
  name?: string;
  description?: string;
  ticket_price?: number;
  numbers_to_draw?: number;
  number_range?: number;
  payout_structure?: {
    [bet_type: string]: {
      payout_multiplier: number;
    };
  };
  is_active?: boolean;
  is_template?: boolean;
  end_time?: string | null;
}

export interface ListGamesParams {
  skip?: number;
  limit?: number;
  is_active?: boolean;
  status?: "scheduled" | "active" | "ended" | "drawing" | "completed" | "cancelled" | null;
}

export interface ScheduleGamePayload {
  end_time: string;
}

export interface StartGameFromTemplatePayload {
  template_id: number;
  end_time: string;
  name: string;
  draw_id: string;
}

export interface ActiveGamesParams {
  skip?: number;
  limit?: number;
}

// Game Configuration API Types
export interface GameConfiguration {
  id: number;
  name: string;
  template_id: number;
  image_url: string;
  is_active: boolean;
  has_active_game: boolean;
  template: GameTemplate;
  created_at: string;
  updated_at: string;
}

export interface CreateGameConfigurationPayload {
  name: string;
  template_id: number;
}

export interface ListGameConfigurationsParams {
  skip?: number;
  limit?: number;
}

export interface LaunchGameFromConfigurationPayload {
  end_time: string;
  draw_id: string;
}

// User Management API Types
export interface User {
  id: number;
  email: string | null;
  phone_number: string;
  full_name?: string | null;
  business_name?: string | null;
  role: string;
  role_id?: number;
  is_active: boolean;
  is_banned: boolean;
  banned_until: string | null;
  ban_reason?: string | null;
  created_at?: string;
  updated_at?: string;
  last_login_at?: string | null;
  lmc_public_id?: string | null;
  retailer_public_id?: string | null;
  lmc_profile?: LMCProfile;
  retailer_profile?: RetailerProfile;
  bank_cashier_profile?: Record<string, unknown> | null;
  wallet?: Wallet;
  banned_by?: User;
  banned_by_id?: number | null;
  deleted_at?: string | null;
  is_soft_deleted?: boolean;
  first_login_pending?: boolean;
  force_password_change?: boolean;
  department?: string | null;
  region?: string | null;
  privileges?: Privilege[];
  permissions?: string[];
  roles?: string[];
}

export interface PaginatedUsers {
  total: number;
  items: User[];
}

export interface Region {
  id: number;
  name: string;
  hex_code: string;
}

export interface Market {
  id: number;
  name: string;
  region_id: number;
  is_active: boolean;
  region: Region;
}

export interface LMCProfile {
  id: number;
  public_id: string;
  user_id: number;
  business_name: string;
  lmc_contact_number: string;
  region: string;
  address: string;
  ghana_card_number: string;
  bank_name: string;
  bank_account_number: string;
  momo_number: string;
  file_attachments: string;
  scheme?: {
    id: number;
    name: string;
    description: string;
    commission_rate: number;
    created_at: string;
    updated_at: string;
  };
}

export interface RetailerProfile {
  id: number;
  public_id: string;
  user_id: number;
  lmc_id: number;
  full_name: string;
  retailer_contact_number: string;
  region: string;
  address: string;
  latitude: number;
  longitude: number;
  ghana_card_number: string;
  assigned_machine_number: string;
  bank_name: string;
  bank_account_number: string;
  momo_number: string;
  commission_rate: number;
  file_attachments: string;
  pos_device?: {
    id: number;
    serial_number: string;
    device_name: string;
    device_model: string | null;
    assigned_retailer_id?: number;
    last_synced_at?: string;
    created_at?: string;
    updated_at?: string;
  };
}

export interface Wallet {
  id: number;
  user_id: number;
  balance: number;
  updated_at: string;
}

// Additional User Management Types

export interface UpdateUserStatusPayload {
  is_active: boolean;
}

export interface UpdateLMCProfilePayload {
  business_name: string;
  lmc_contact_number: string;
  region: string;
  address: string;
  ghana_card_number: string;
  bank_name: string;
  bank_account_number: string;
  momo_number: string;
  momo_wallet_provider?: 'MTN' | 'Vodafone' | 'AirtelTigo';
  type_of_lmc?: string;
  scheme_id?: number;
}

export interface UpdateRetailerProfilePayload {
  full_name: string;
  retailer_contact_number: string;
  region: string;
  address: string;
  ghana_card_number: string;
  bank_name: string;
  bank_account_number: string;
  momo_number: string;
  momo_wallet_provider?: 'MTN' | 'Vodafone' | 'AirtelTigo';
  device_serial_number?: string;
  allow_multiple_devices?: boolean;
}

export interface AssignRetailerToLMCPayload {
  lmc_profile_id: number;
}

export interface CreateRetailerForLMCPayload {
  email: string;
  phone_number: string;
  password?: string;  // Optional: retailers are created unclaimed and set their own password on first-login claim
  full_name: string;
  retailer_contact_number: string;
  market_id: number;  // Changed from region string to market_id
  address: string;
  latitude: number;
  longitude: number;
  id_type: string;  // ghana_card, drivers_license, voter_id, passport
  id_number: string;
  assigned_machine_number: string;
  bank_name: string;
  bank_account_number: string;
  bank_branch: string;
  bank_sort_code: string;
  momo_number: string;
  momo_wallet_provider: string;  // MTN, AIRTELTIGO, TELECEL
  file_attachments: string;
  device_serial_number?: string;  // Optional: bound at claim if omitted
}

export interface GrantLMCRolePayload {
  business_name: string;
  lmc_contact_number: string;
  region: string;
  address: string;
  ghana_card_number: string;
  bank_name: string;
  bank_account_number: string;
  momo_number: string;
  file_attachments: string;
}

export interface GrantRetailerRolePayload {
  full_name: string;
  retailer_contact_number: string;
  region: string;
  address: string;
  latitude: number;
  longitude: number;
  ghana_card_number: string;
  assigned_machine_number: string;
  bank_name: string;
  bank_account_number: string;
  momo_number: string;
  file_attachments: string;
}

export interface UpdateUserPasswordPayload {
  new_password: string;
}

export interface BanUserPayload {
  reason: string;
  duration_days?: number;
}

export interface WalletTopupPayload {
  amount: number;
  description: string;
}

export interface WalletTransaction {
  id: number;
  amount: number;
  transaction_type: string;
  description: string;
  status: string;
  reference_id: string;
  gateway_transaction_id: string;
  balance_after: number;
  created_at: string;
  balance_before: number;
}

export interface PaginatedWalletTransactions {
  total: number;
  items: WalletTransaction[];
}

export interface UserActivity {
  timestamp: string;
  activity_type: string;
  description: string;
  amount?: number;
  reference_id?: string;
}

export interface PaginatedUserActivity {
  total: number;
  items: UserActivity[];
  summary?: {
    total_intakes: string;
    total_stakes: string;
  };
}

export interface WalletTransactionParams {
  skip?: number;
  limit?: number;
  from_date?: string;
  to_date?: string;
  export_csv?: boolean;
  export_xlsx?: boolean;
}

export interface UserActivityParams {
  skip?: number;
  limit?: number;
}

export interface TicketBanPayload {
  reason: string;
  ticket_number?: string | null;
}

export interface TicketActionResponse {
  ticket_id: number;
  status: string;
  message: string;
}

export interface EnterWinningNumbersPayload {
  winning_numbers: string;
}

export interface CommissionPayoutResponse {
  message: string;
  paid_to_retailer: boolean;
  payouts: Array<{
    user_id: number;
    amount_paid: number;
  }>;
}

// Cash Payout API Types
export type CashPayoutStatus = 
  | 'pending' 
  | 'approved' 
  | 'approved_final' 
  | 'paid' 
  | 'partial' 
  | 'closed' 
  | 'rejected';

export interface UserSummary {
  id: number;
  email: string;
  full_name: string | null;
}

export interface Beneficiary {
  name: string;
  phone: string;
  address?: string;
  id_number?: string;
}

export interface PartialPayment {
  id: number;
  amount: number;
  payment_date: string;
  recorded_by: UserSummary;
  notes?: string;
}

export interface TicketDetails {
  id?: number;
  public_id: string;
  game_name: string;
  draw_date: string;
  amount_won: number;
  winning_amount?: number;
  player_email?: string;
  player_phone?: string;
  status: string;
  payout_status?: string;
  claimed_at?: string;
  message?: string;
  user_id?: number;
  game_id?: number;
  expires_at?: string;
  created_at?: string;
  stake_date?: string;
  bet_lines?: Array<Record<string, unknown>>;
  game?: Record<string, unknown>;
  staked_bets?: Array<Record<string, unknown>>;
  draw_id?: string;
}

export interface CashPayout {
  id: number;
  ticket_number: string;
  ticket_details?: TicketDetails;
  amount: number;
  amount_paid: number;
  payment_type: 'full' | 'partial';
  payout_method: 'cash';
  beneficiary: Beneficiary;
  status: CashPayoutStatus;
  requested_by_user: UserSummary;
  first_approver: UserSummary | null;
  first_approval_comment: string | null;
  approved_at: string | null;
  final_approver: UserSummary | null;
  final_approval_comment: string | null;
  approved_at_final: string | null;
  rejection_reason: string | null;
  rejected_at: string | null;
  rejected_by_user: UserSummary | null;
  payment_recorded_by: UserSummary | null;
  payment_date: string | null;
  partial_payments: PartialPayment[];
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CashPayoutCreateRequest {
  ticket_number: string;
  amount: number;
  payment_type: 'full' | 'partial';
  beneficiary: Beneficiary;
}

export interface CashPayoutApproveRequest {
  comment?: string;
}

export interface CashPayoutRejectRequest {
  reason: string;
}

export interface CashPayoutPaymentRequest {
  amount: number;
  notes?: string;
}

export interface CashPayoutListParams {
  status?: CashPayoutStatus;
  skip?: number;
  limit?: number;
}

export interface PaginatedCashPayouts {
  total: number;
  items: CashPayout[];
}

// Reports API Types
export interface GameActivityReport {
  game_id: number;
  game_name: string;
  is_active: boolean;
  total_tickets_sold: number;
  total_stake_amount: number;
  total_draws: number;
  total_winnings_paid: number;
}

export interface LMCPerformanceItem {
  lmc_id: number;
  lmc_user_id: number;
  lmc_email: string;
  total_assigned_retailers: number;
  total_retailer_sales: number;
  total_commission_paid: number;
}

export interface LMCPerformanceReport {
  total: number;
  items: LMCPerformanceItem[];
}

export interface DetailedLMCPerformance {
  lmc_id: number;
  lmc_user_id: number;
  lmc_email: string;
  total_assigned_retailers: number;
  total_retailer_sales: number;
  total_commission_paid: number;
  retailers: RetailerSalesData[];
}

export interface RetailerSalesData {
  retailer_user_id: number;
  full_name: string;
  public_id: string;
  total_commission_generated: number;
  total_tickets_sold?: number;
  total_stake_amount?: number;
  total_winnings_paid?: number;
}

export interface BannedTicketItem {
  id: number;
  user_id: number;
  game_id: number;
  draw_id: number;
  total_stake_amount: number;
  status: string;
  ban_reason: string;
  winning_amount: number;
  expires_at: string;
  created_at: string;
  stake_date: string;
  bet_lines: BetLine[];
}

export interface BetLine {
  bet_type: string;
  numbers_staked: string;
  stake_per_line: string;
  id: number;
  line_cost: string;
  winning_amount: string;
  matched_numbers: string;
}

export interface BannedTicketsReport {
  total: number;
  items: BannedTicketItem[];
}

export interface BannedTicketListItem {
  total_stake_amount: string;
  status: string;
  winning_amount: string;
  ban_reason: string;
  id: number;
  public_id: string;
  user_id: number;
  game_id: number;
  expires_at: string;
  created_at: string;
  stake_date: string;
  bet_lines: BetLine[];
  game: {
    name: string;
    is_active: boolean;
    start_time: string;
    end_time: string;
    image_url: string;
    winning_numbers: number[];
    status: string;
    id: number;
    public_id: string;
    template: {
      name: string;
      description: string;
      game_type: string;
      ticket_price: number;
      winning_numbers_count: number;
      number_range: number;
      image_url: string;
      id: number;
      created_at: string;
      updated_at: string;
    };
  };
  draw_id: string;
}

export interface BannedTicketListResponse {
  total: number;
  items: BannedTicketListItem[];
}

export interface BannedTicketListParams {
  skip?: number;
  limit?: number;
  public_id?: string;
}

export interface LiveGameSalesItem {
  game_id: number;
  draw_id: string;
  ticket_id: number;
  bet_count: number;
  staked_numbers: string;
  retailer_number: string;
  lmc_public_id: string | null;
  serial_number: string;
  sales_channel: string;
  sales_time: string;
  ticket_number: number;
  paid: string;
  expired: string;
}

export interface LiveGameSalesReport {
  total: number;
  items: LiveGameSalesItem[];
}

export interface LiveGameSalesParams extends PaginationParams {
  export_csv?: boolean;
  export_xlsx?: boolean;
}

// Detailed Draw Accounting Report Types
export interface DetailedDrawAccountingItem {
  serial_no: number;
  draw_id: string;
  product_name: string;
  ticket_public_id: string;
  sales_timestamp: string;
  sales_channel: string;
  stakes_per_line: string;
  game_type: string;
  bet_type: string;
  staked_no: string;
  retailer: string;
  winning_no: string | null;
  no_of_bets: number;
  no_of_bets_cumulative: number;
  amount_staked: number;
  amount_staked_cumulative: number;
  win_lose: string;
  claim_status: string;
  expiry_status: string;
  win_bets_cumulative: number;
  winning_amount: number;
  winning_amount_cumulative: number;
}

export interface DetailedDrawAccountingReport {
  total: number;
  items: DetailedDrawAccountingItem[];
}

export interface DetailedDrawAccountingParams extends PaginationParams {
  game_id?: number | null;
  template_id?: number | null;
  date?: string;
  closing_date?: string;
  export_csv?: boolean;
  export_xlsx?: boolean;
}

export interface MultiDrawAccountingParams extends PaginationParams {
  game_ids?: string | null;
  game_configuration_ids?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  export_csv?: boolean;
  export_xlsx?: boolean;
  export_pdf?: boolean;
}

export interface MultiDrawAccountingReport {
  total: number;
  items: DetailedDrawAccountingItem[];
}

export interface PayoutDetail {
  ticket_id: number;
  winning_amount: number;
  paid_at: string;
  payout_method: string;
  game_name: string;
  draw_identifier: string;
  retailer_public_id: string;
}

export interface PayoutReconciliationReport {
  summary: {
    total_payouts_count: number;
    total_payouts_amount: number;
  };
  total_details: number;
  details: PayoutDetail[];
}

export interface MonetaryTransactionItem {
  transaction_id: number;
  timestamp: string;
  user_id: number;
  user_email: string;
  user_public_id: string;
  transaction_type: string;
  amount: number;
  description: string;
  status: string;
}

export interface MonetaryTransactionsReport {
  total: number;
  items: MonetaryTransactionItem[];
}

export interface CashTopupItem {
  transaction_id: number;
  timestamp: string;
  amount: number;
  description: string;
  recipient_user_id: number;
  recipient_email: string;
  recipient_public_id: string;
  admin_user_id: number;
  admin_email: string;
}

export interface CashTopupsReport {
  total: number;
  items: CashTopupItem[];
}

export interface FinancialActivityItem {
  role: string;
  total_intake: {
    admin_topups: number;
    momo_deposits: number;
    lmc_topups: number;
    p2p_transfers: number;
    winnings_reloaded: number;
  };
  total_winnings: number;
  total_commissions_paid: number;
}

export interface FinancialActivityReport {
  items: FinancialActivityItem[];
}

export interface LMCSalesSummary {
  total_tickets_sold: number;
  total_stake_amount: number;
  total_winnings_paid: number;
  total_commission_generated: number;
}

export interface LMCCommissionItem {
  retailer_user_id: number;
  full_name: string;
  public_id: string;
  total_commission_generated: number;
}

export interface LMCCommissionReport {
  total: number;
  items: LMCCommissionItem[];
}

export interface SingleRetailerSalesReport {
  total_tickets_sold: number;
  total_stake_amount: number;
  total_winnings_paid: number;
  total_commission_generated: number;
  retailer_user_id: number;
  full_name: string;
}

export interface ActiveRetailerItem {
  id: number;
  user_id: number;
  retailer_name: string;
  retailer_public_id: string;
  is_approved: boolean;
  is_active: boolean;
  region: string;
  address: string;
  retailer_contact_number: string;
  ghana_card_number: string;
  lmc_id: number;
  latitude: number | null;
  longitude: number | null;
  last_activity_at: string | null;
  last_login_device_serial: string;
  last_login_at: string;
  balance: string;
  last_sale_amount: string;
  last_sale_date: string;
}

export interface ActiveRetailersReport {
  total: number;
  items: ActiveRetailerItem[];
}

export interface LMCCommissionPayoutItem {
  lmc_id: number;
  lmc_public_id: string;
  business_name: string;
  momo_number: string;
  bank_account_number: string;
  total_deposits?: number | string;  // Retailer deposits that generated this commission
  total_commission: number;
  payout_status: string;
}

export interface LMCCommissionPayoutReport {
  total: number;
  total_commission_amount: string;
  items: LMCCommissionPayoutItem[];
}

export interface GameStatistics {
  game_id: number;
  draw_id?: string;
  game_name: string;
  total_tickets_sold: number;
  /** API returns total_sale; frontend may alias to total_stake_amount */
  total_sale?: number;
  /** API returns total_win; frontend may alias to total_winning_amount */
  total_win?: number;
  total_stake_amount?: number;
  total_winning_amount?: number;
  payout_percentage: number;
}

// Company Report Types
export interface CompanyReport {
  start_date: string;
  end_date: string;
  total_momo_deposits: string;
  total_bank_deposits: string;
  total_admin_topups: string;
  total_lmc_topups: string;
  total_deposits: string;
  total_stakes: string;
  total_wins_paid: string;
  total_bonuses_given: string;
  total_commissions_paid: string;
  total_p2p_transfers: string;
  net_revenue: string;
  gross_gaming_revenue: string;
  total_transactions: number;
  total_tickets_sold: number;
  total_winning_tickets: number;
  total_winnings_reloaded: string;
}

export interface CompanyReportParams {
  start_date?: string;
  end_date?: string;
  export_csv?: boolean;
  export_xlsx?: boolean;
  export_pdf?: boolean;
}

// Win Report Types
export interface WinPerProductSummary {
  draw_time: string;
  draw_name: string;
  draw_status: string;
  winning_result: string;
  no_of_tkts: number;
  sale_value: string;
  avg_sale_per_tkt: string;
  no_of_winning_tkts: number;
  winning_amount: string;
  unclaimed_tkts: number;
  average_sale_ret: string;
  ppr: string;
}

export interface WinReportItem {
  product_name: string;
  game_type: string;
  draw_name: string;
  event_number: string;
  ticket_number_masked: string;
  ticket_public_id: string;
  staked_numbers?: string;
  bet_type?: string;
  line_winning_amount?: string | null;
  matched_numbers?: string | null;
  unit_price?: string | null;
  winning_numbers?: string | null;
  lmc_id: string;
  retailer_id: string;
  sales_region: string;
  ticket_sales_amount: string;
  sales_date_time: string;
  total_amount_won: string;
  win_status: string;
  payment_method?: string; // mobile_money, pos, cash_payout, cheque, or N/A
  ban_status: boolean; 
  ban_reason?: string; 
}

export interface WinsPerProductOverallSummary {
  total_sales: string;
  total_winnings: string;
  total_tickets: number;
  total_winning_tickets: number;
  total_unclaimed_tickets: number;
  ppr: string;
}

export interface WinsPerProductReport {
  total: number;
  overall_summary?: WinsPerProductOverallSummary;
  summary: WinPerProductSummary[];
  items: WinReportItem[];
}

export interface WinsPerPeriodSummary {
  period_start: string;
  period_end: string;
  total_wins: number;
  pending_wins: number;
  claimed_wins: number;
  expired_wins: number;
  total_amount_won: string;
  total_sales_amount: string;
  products_count: number;
}

export interface WinsPerPeriodReport {
  total: number;
  summary: WinsPerPeriodSummary;
  items: WinReportItem[];
}

// Payment Report Types
export interface PaymentReportItem {
  product_name: string;
  wins_count: number;
  lmc_id: string;
  retailer_id: string;
  total_ticket_amount_pending: string;
  sales_date_time: string;
  total_amount_won: string;
  event_number: string;
  ticket_number_masked: string;
  ticket_number_full: string;
  payment_source: string;
  payee_name: string;
  phone_number_or_pos_id: string;
  id_type: string;
  id_number: string;
  full_name: string;
  payment_time: string;
}

export interface PaymentPerProductReport {
  total: number;
  items: PaymentReportItem[];
}

export interface PaymentPerPeriodReport {
  total: number;
  items: PaymentReportItem[];
}

export interface PaymentPerProductParams extends PaginationParams {
  game_configuration_id?: number | null;
  start_date?: string | null;
  end_date?: string | null;
  lmc_id?: number | null;
  retailer_id?: number | null;
  export_csv?: boolean;
  export_xlsx?: boolean;
  export_pdf?: boolean;
}

export interface PaymentPerPeriodParams extends PaginationParams {
  start_date?: string | null;
  end_date?: string | null;
  lmc_id?: number | null;
  retailer_id?: number | null;
  export_csv?: boolean;
  export_xlsx?: boolean;
  export_pdf?: boolean;
}

export interface WinsPerProductParams extends PaginationParams {
  game_configuration_id?: number | null;
  game_template_name?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  lmc_id?: number | null;
  retailer_id?: number | null;
  region_id?: number | null;
  market_ids?: number[] | null;
  payment_method?: string | null;
  granularity?: 'ticket' | 'bet_line' | null;
  /** Filter to only include banned tickets when true. */
  is_banned?: boolean | null;
  export_csv?: boolean;
  export_xlsx?: boolean;
  export_pdf?: boolean;
}

export interface WinsPerPeriodParams extends PaginationParams {
  game_configuration_id?: number | null;
  game_template_name?: string | null;
  start_date: string;
  end_date: string;
  lmc_id?: number | null;
  retailer_id?: number | null;
  region_id?: number | null;
  market_ids?: number[] | null;
  payment_method?: string | null;
  granularity?: 'ticket' | 'bet_line' | null;
  /** Filter to only include banned tickets when true. */
  is_banned?: boolean | null;
  export_csv?: boolean;
  export_xlsx?: boolean;
  export_pdf?: boolean;
}

export interface DrawResultParams {
  config_id: number;
  date: string;
}

export interface DrawResult {
  id: number;
  public_id: string;
  end_time: string;
  winning_numbers: number[];
}

// Sales Report Types
export interface SalesPerProductSummary {
  product_name: string;
  total_tickets: number;
  valid_tickets: number;
  cancelled_tickets: number;
  total_sales_amount: string;
  total_bets: number;
}

export interface SalesReportItem {
  product_name: string;
  lmc_id: string;
  retailer_id: string;
  market_name: string;
  region_name: string;
  stake_numbers: string;
  stake_type: string;
  number_of_bets: number;
  unit_price?: string | null;  // Bet_line mode: stake per combination; Ticket mode: null
  total_ticket_amount: string;
  sales_date_time: string;
  draw_time: string;
  event_number: string;
  ticket_number_masked: string;
  status: string;
}

export interface SalesPerProductReport {
  total: number;
  summary: SalesPerProductSummary[];
  items: SalesReportItem[];
}

export interface SalesPerDaySummary {
  sales_date: string;
  total_tickets: number;
  valid_tickets: number;
  cancelled_tickets: number;
  total_sales_amount: string;
  total_bets: number;
  products_count: number;
}

export interface SalesPerDayReport {
  total: number;
  summary: SalesPerDaySummary[];
  items: SalesReportItem[];
}

export interface SalesPerProductParams extends PaginationParams {
  game_configuration_id?: number | null;
  start_date?: string | null;
  end_date?: string | null;
  lmc_id?: number | null;
  retailer_id?: number | null;
  region_id?: number | null;
  market_ids?: number[] | null;
  granularity?: 'ticket' | 'bet_line' | null;
  export_csv?: boolean;
  export_xlsx?: boolean;
  export_pdf?: boolean;
}

export interface SalesPerDayParams extends PaginationParams {
  start_date: string;
  end_date: string;
  lmc_id?: number | null;
  retailer_id?: number | null;
  region_id?: number | null;
  market_ids?: number[] | null;
  granularity?: 'ticket' | 'bet_line' | null;
  export_csv?: boolean;
  export_xlsx?: boolean;
  export_pdf?: boolean;
}

// Draw Analysis Report Types
export interface DrawAnalysisReportItem {
  product_name: string;
  lmc_id: string;
  retailer_id: string;
  market_name: string;
  region_name: string;
  total_ticket_amount: string;
  total_win_amount: string;
  sales_date_time: string;
  event_number: string;
  collection: string;
  payout_ratio: string;
}

export interface DrawAnalysisReport {
  total: number;
  items: DrawAnalysisReportItem[];
}

export interface DrawAnalysisParams extends PaginationParams {
  game_configuration_id?: number | null;
  start_date?: string | null;
  end_date?: string | null;
  lmc_id?: number | null;
  retailer_id?: number | null;
  region_id?: number | null;
  market_ids?: number[] | null;
  export_csv?: boolean;
  export_xlsx?: boolean;
  export_pdf?: boolean;
}

// Unclaimed Prizes Report Types
export interface UnclaimedSummaryItem {
  product_name: string;
  event_number: string;
  total_sales: string;
  total_win: string;
  total_paid: string;
  total_unpaid: string;
}

export interface UnclaimedSummaryReport {
  total: number;
  items: UnclaimedSummaryItem[];
}

export interface UnclaimedDetailedItem {
  product_name: string;
  lmc_id: string;
  retailer_id: string;
  total_ticket_amount: string;
  sales_date_time: string;
  total_amount_won: string;
  event_number: string;
  ticket_number: string;
}

export interface UnclaimedDetailedReport {
  total: number;
  items: UnclaimedDetailedItem[];
}

export interface UnclaimedSummaryParams extends PaginationParams {
  game_configuration_id?: number | null;
  start_date?: string | null;
  end_date?: string | null;
  export_csv?: boolean;
  export_xlsx?: boolean;
  export_pdf?: boolean;
}

export interface UnclaimedDetailedParams extends PaginationParams {
  game_configuration_id?: number | null;
  start_date?: string | null;
  end_date?: string | null;
  lmc_id?: number | null;
  retailer_id?: number | null;
  export_csv?: boolean;
  export_xlsx?: boolean;
  export_pdf?: boolean;
}

// Bonus Tiers (Deposit Bonus Tiers) - Admin
export interface BonusTier {
  id: number;
  name: string;
  min_deposit: string;
  max_deposit: string | null;
  bonus_percentage: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ListBonusTiersParams {
  skip?: number;
  limit?: number;
  is_active?: boolean | null;
}

// Admin Bonuses - Payout management
export interface BonusPayoutResult {
  processed_count: number;
  failed_count: number;
  total_paid: string;
}

export interface BonusRecord {
  id: number;
  earned_at: string;
  amount: string;
  payout_status: 'pending' | 'paid' | 'failed' | 'overridden';
  paid_at?: string | null;
  momo_number?: string | null;
  wallet_provider?: string | null;
  gateway_reference?: string | null;
  failure_reason?: string | null;
  admin_note?: string | null;
  // The deposit that produced this bonus
  deposit_amount?: string | null;
  deposit_reference?: string | null;
  deposit_date?: string | null;
}

export interface RetailerBonusesSummaryItem {
  retailer_user_id: number;
  retailer_public_id: string;
  retailer_name: string;
  momo_number: string | null;
  total_deposits?: string;  // Retailer's own deposits that generated the bonus
  total_earned: string;
  total_paid: string;
  total_pending: string;
  total_failed: string;
}

export interface RetailerBonusesSummary {
  total: number;
  items: RetailerBonusesSummaryItem[];
}

export interface RetailerBonusesDrilldown {
  total: number;
  items: BonusRecord[];
}

export interface RetailerBonusesParams extends PaginationParams {
  start_date?: string | null;
  end_date?: string | null;
}

// System settings (super-admin)
export interface SystemSettings {
  id?: number;
  key: string;
  value: unknown;
}


// Collection Report Types
export interface LmcWiseCollectionItem {
  lmc_id: string;
  retailer_id: string;
  retailer_name: string | null;
  amount_purchased: number;
  transaction_reference: string;
  transaction_datetime: string;
  bank: string;
  branch: string;
  cashier_info: string;
  source: string;
}

export interface LmcWiseCollectionReport {
  total: number;
  results: LmcWiseCollectionItem[];
}

export interface BankWiseCollectionItem {
  bank_name: string;
  bank_branch: string;
  total_amount: string;
  pending_amount: string;
  confirmed_amount: string;
  transaction_count: number;
}

export interface BankWiseCollectionReport {
  total: number;
  results: BankWiseCollectionItem[];
}

export interface DetailedCollectionItem {
  lmc_id: string;
  retailer_id: string;
  retailer_name: string | null;
  amount_purchased: number;
  transaction_reference: string;
  transaction_datetime: string;
  source: string;
  branch: string;
}

export interface DetailedCollectionReport {
  total: number;
  results: DetailedCollectionItem[];
}

export interface LmcWiseCollectionParams extends PaginationParams {
  lmc_id?: number | null;
  start_date?: string | null;
  end_date?: string | null;
  export_csv?: boolean;
  export_xlsx?: boolean;
  export_pdf?: boolean;
}

export interface BankWiseCollectionParams extends PaginationParams {
  bank_name?: string | null;
  bank_branch?: string | null;
  export_csv?: boolean;
  export_xlsx?: boolean;
  export_pdf?: boolean;
}

export interface DetailedCollectionParams extends PaginationParams {
  start_date: string;
  end_date: string;
  lmc_id?: number | null;
  export_csv?: boolean;
  export_xlsx?: boolean;
  export_pdf?: boolean;
}

// Deposits Report Types
export interface DepositsReportItem {
  id: number;
  reference_id: string;
  created_at: string;
  amount: number;
  transaction_type: string;
  status: string;
  description: string;
  balance_after: number | null;
  payout_wallet_provider: string | null;
  payout_recipient_momo: string | null;
  gateway_transaction_id: string | null;
  bank_name: string | null;
  bank_branch: string | null;
  cashier_name: string | null;
  user_id: number;
  user_role: string;
  lmc_public_id: string | null;
  lmc_business_name: string | null;
  lmc_region: string | null;
  retailer_public_id: string | null;
  retailer_full_name: string | null;
  retailer_region: string | null;
}

export interface DepositsReport {
  total: number;
  items: DepositsReportItem[];
}

export interface DepositsReportParams extends PaginationParams {
  start_date?: string | null;
  end_date?: string | null;
  region?: string | null;
  lmc_id?: number | null;
  retailer_id?: number | null;
  momo_provider?: string | null;
  min_amount?: number | null;
  max_amount?: number | null;
  transaction_type?: string | null;
  status?: string | null;
  export_csv?: boolean;
  export_xlsx?: boolean;
  export_pdf?: boolean;
}

// Search API Types
export interface SearchLmcRetailersParams extends PaginationParams {
  search?: string | null;
  lmc_id?: number | null;
  region_id?: number | null;  // Filter by region (shows all markets within region)
  market_ids?: number[] | null; // Filter by specific markets (array of IDs, ignored if region_id is set)
}

export interface SearchLmcRetailersResponse {
  total: number;
  items: User[];
}

// Dashboard API Types
export interface DashboardStats {
  activeGames: { value: string };
  totalUsers: { value: string };
  pendingDraws: { value: string };
  revenueThisMonth: { value: string };
}

export interface DashboardAnalytics {
  userRegistrations: Array<{ date: string; value: number }>;
  revenue: Array<{ date: string; value: number }>;
  gamePerformance: Array<{ game_name: string; total_revenue: number }>;
}

export interface RecentActivity {
  timestamp: string;
  admin_email: string;
  action: string;
  details: string;
}

export interface UserRegistrationAnalytics {
  date: string;
  value: number;
}

export interface RevenueAnalytics {
  date: string;
  value: number;
}

export interface GamePerformanceAnalytics {
  game_name: string;
  total_revenue: number;
}

export interface DashboardAnalyticsParams {
  start_date?: string;
  end_date?: string;
}

export interface GamePerformanceParams {
  limit?: number;
}

export interface RecentActivitiesParams {
  limit?: number;
}

// Common API Params Types
export interface ListUsersParams {
  search?: string;
  role?: 'admin' | 'lmc' | 'retailer' | 'super_admin';
  is_active?: boolean;
  is_banned?: boolean;
  limit?: number;
  offset?: number;
  skip?: number;
  include_deleted?: boolean;
  region_id?: number;  // Filter by region (shows all markets within region)
  market_ids?: number[]; // Filter by specific markets (array of IDs, ignored if region_id is set)
}

// Common report parameters
export interface DateRangeParams {
  start_date?: string;
  end_date?: string;
}

export interface PaginationParams {
  skip?: number;
  limit?: number;
}


export interface CreateLMCPayload {
  email: string;
  phone_number: string;
  password: string;
  business_name: string;
  lmc_contact_number: string;
  market_id: number;  // Changed from region string to market_id
  address: string;
  id_type: string;  // ghana_card, drivers_license, voter_id, passport
  id_number: string;
  bank_name: string;
  bank_account_number: string;
  bank_branch?: string;
  bank_sort_code?: string;
  momo_number: string;
  momo_wallet_provider: string;
  full_name: string;
  file_attachments?: string;
}

export interface CreateRetailerPayload {
  email: string;
  phone_number: string;
  password: string;
  full_name: string;
  retailer_contact_number: string;
  market_id: number;  // Changed from region string to market_id
  address: string;
  ghana_card_number: string;
  bank_name: string;
  bank_account_number: string;
  momo_number: string;
  device_serial_number: string;
}

export interface CreateAdminPayload {
  email: string;
  phone_number: string;
  password: string;
}

export interface CreateSuperAdminPayload {
  email: string;
  phone_number: string;
  password: string;
}

export interface CreateSupportPayload {
  email: string;
  phone_number: string;
  password: string;
}

// Financial Management API Types
export interface WalletTopupPayload {
  amount: number;
  description: string;
}

export interface WalletTransaction {
  id: number;
  user_id: number;
  amount: number;
  type: string;
  description: string;
  balance_after: number;
  created_at: string;
}

export interface CommissionPayoutResponse {
  message: string;
  paid_to_retailer: boolean;
  payouts: Array<{
    user_id: number;
    amount_paid: number;
  }>;
}

// Draw Management API Types
export interface Draw {
  id: number;
  game_id: number;
  draw_identifier: string;
  draw_time: string;
  winning_numbers: string;
  winning_numbers_entry1: string;
  winning_numbers_entry2: string;
  winning_numbers_confirmed_at: string;
  is_completed: boolean;
  created_by_admin_id: number;
  admin_entry1_id: number;
  admin_entry2_id: number;
  game: Game;
  created_by: User;
  admin_entry1: User;
  admin_entry2: User;
}

export interface CreateDrawPayload {
  draw_identifier: string;
}

export interface EnterWinningNumbersPayload {
  winning_numbers: string;
}

export interface WinningNumbersStatus {
  game_id: number;
  status: string;
  entry1_made: boolean;
  entry1_by_admin_email: string;
  entry1_timestamp: string;
  entry2_made: boolean;
  entry2_by_admin_email: string;
  entry2_timestamp: string;
  is_confirmed: boolean;
  confirmed_at: string;
  message: string;
}

// Broadcast Messages API Types
export interface BroadcastMessage {
  id: number;
  message: string;
  target_role: "lmc" | "retailer";
  admin_user_id: number;
  created_at: string;
  admin_email: string;
}

export interface CreateBroadcastPayload {
  message: string;
  target_role: "lmc" | "retailer";
}

export interface GetBroadcastsParams {
  target_role?: "lmc" | "retailer" | null;
  start_date?: string | null;
  end_date?: string | null;
  skip?: number;
  limit?: number;
}

export interface BroadcastsResponse {
  total: number;
  items: BroadcastMessage[];
}

export interface DrawsByClosingDateParams {
  game_template_id: number;
  closing_date: string; // YYYY-MM-DD format
}

// Game Management API Functions
export const gameAPI = {
  // Create a new game
  createGame: async (payload: CreateGamePayload): Promise<Game> => {
    const response: AxiosResponse<Game> = await apiClient.post('/super-admin/games', payload);
    return response.data;
  },

  // List games with optional filters
  listGames: async (params?: ListGamesParams): Promise<Game[]> => {
    const response: AxiosResponse<Game[]> = await apiClient.get('/admin/games', {
      params: params || {},
    });
    return response.data;
  },

  // List games with optional filters
  getTemplates: async (params?: ListGamesParams): Promise<Game[]> => {
    const response: AxiosResponse<Game[]> = await apiClient.get('/admin/games/templates', {
      params: params || {},
    });
    return response.data;
  },

  // Get a specific game by ID
  getGame: async (gameId: number): Promise<Game> => {
    const response: AxiosResponse<Game> = await apiClient.get(`/admin/games/${gameId}`);
    return response.data;
  },

  // Update a game
  updateGame: async (gameId: number, payload: UpdateGamePayload): Promise<Game> => {
    const response: AxiosResponse<Game> = await apiClient.put(`/admin/games/${gameId}`, payload);
    return response.data;
  },

  // Clone a game
  cloneGame: async (gameId: number): Promise<Game> => {
    const response: AxiosResponse<Game> = await apiClient.post(`/admin/games/${gameId}/clone`);
    return response.data;
  },

  // Get games by template ID
  getGamesByTemplate: async (templateId: number): Promise<Game[]> => {
    const response: AxiosResponse<Game[]> = await apiClient.get(`/admin/games/by-template/${templateId}`);
    return response.data;
  },

  // Delete a game (if supported by your API)
  deleteGame: async (gameId: number): Promise<void> => {
    await apiClient.delete(`/admin/games/${gameId}`);
  },

  // Schedule game from template
  scheduleGameFromTemplate: async (templateId: number, payload: ScheduleGamePayload): Promise<Game> => {
    const response: AxiosResponse<Game> = await apiClient.post(`/admin/games/schedule-from-template/${templateId}`, payload);
    return response.data; 
  },

  // Get active games
  getActiveGames: async (params?: ActiveGamesParams): Promise<Game[]> => {
    const response: AxiosResponse<Game[]> = await apiClient.get('/admin/games/active', {
      params: params || {},
    });
    return response.data;
  },

  // Start a new game from template
  startGameFromTemplate: async (payload: StartGameFromTemplatePayload): Promise<Game> => {
    const response: AxiosResponse<Game> = await apiClient.post('/admin/games/start', payload);
    return response.data;
  },

  // Enter winning numbers for a game
  enterWinningNumbers: async (gameId: number, payload: EnterWinningNumbersPayload): Promise<Game> => {
    const response: AxiosResponse<Game> = await apiClient.post(`/admin/games/${gameId}/winning-numbers/`, payload);
    return response.data;
  },

  // Get winning numbers entry status for a game
  getWinningNumbersStatus: async (gameId: number): Promise<WinningNumbersStatus> => {
    const response: AxiosResponse<WinningNumbersStatus> = await apiClient.get(`/admin/games/${gameId}/winning-numbers-status`);
    return response.data;
  },

  // Get a specific game by ID (alias for getGame)
  getGameById: async (gameId: number): Promise<Game> => {
    const response: AxiosResponse<Game> = await apiClient.get(`/admin/games/${gameId}`);
    return response.data;
  },

  // Upload image for a game instance
  uploadGameImage: async (gameId: number, file: File): Promise<Game> => {
    const formData = new FormData();
    formData.append('file', file);

    const response: AxiosResponse<Game> = await apiClient.post(
      `/admin/games/${gameId}/upload-image`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data;
  },

  // Get game by configuration and end date
  // Finds a specific game by configuration ID and the date when the game ended
  getGameByConfigAndDate: async (configId: number, endDate: string): Promise<Game> => {
    const response: AxiosResponse<Game> = await apiClient.get('/admin/games/by-config-and-date', {
      params: {
        config_id: configId,
        end_date: endDate,
      },
    });
    return response.data;
  },
};

// Bonus Management API (Admin)
export const bonusAPI = {
  // Bonus tiers (deposit bonus tiers)
  listBonusTiers: async (params?: ListBonusTiersParams): Promise<BonusTier[]> => {
    const response: AxiosResponse<BonusTier[]> = await apiClient.get('/admin/bonus-tiers/', { params });
    return response.data;
  },

  updateBonusTier: async (tierId: number, payload: Partial<BonusTier>): Promise<BonusTier> => {
    const response: AxiosResponse<BonusTier> = await apiClient.put(`/admin/bonus-tiers/${tierId}`, payload);
    return response.data;
  },

  // Trigger payout job
  triggerPayoutJob: async (): Promise<BonusPayoutResult> => {
    const response: AxiosResponse<BonusPayoutResult> = await apiClient.post('/admin/bonuses/trigger-payout-job');
    return response.data;
  },

  // Retry a failed bonus
  retryBonus: async (bonusId: number): Promise<BonusRecord> => {
    const response: AxiosResponse<BonusRecord> = await apiClient.post(`/admin/bonuses/${bonusId}/retry`);
    return response.data;
  },

  // Override / Close a record with admin note (passed as query param admin_note)
  overrideBonus: async (bonusId: number, adminNote: string): Promise<BonusRecord> => {
    const response: AxiosResponse<BonusRecord> = await apiClient.post(`/admin/bonuses/${bonusId}/override`, null, {
      params: { admin_note: adminNote },
    });
    return response.data;
  },
};

// Game Template API Functions (New endpoint)
export const templateAPI = {
  // Create a new game template using the new endpoint
  createTemplate: async (payload: CreateGameTemplatePayload): Promise<GameTemplate> => {
    const response: AxiosResponse<GameTemplate> = await apiClient.post('/admin/templates/', payload);
    return response.data;
  },

  // List all game templates
  listTemplates: async (): Promise<GameTemplate[]> => {
    const response: AxiosResponse<GameTemplate[]> = await apiClient.get('/admin/templates/');
    return response.data;
  },

  // Get a specific template by ID
  getTemplate: async (templateId: number): Promise<GameTemplate> => {
    const response: AxiosResponse<GameTemplate> = await apiClient.get(`/admin/templates/${templateId}`);
    return response.data;
  },

  // Update a template
  updateTemplate: async (templateId: number, payload: Partial<CreateGameTemplatePayload>): Promise<GameTemplate> => {
    const response: AxiosResponse<GameTemplate> = await apiClient.put(`/admin/templates/${templateId}`, payload);
    return response.data;
  },

  // Delete a template
  deleteTemplate: async (templateId: number): Promise<void> => {
    await apiClient.delete(`/admin/templates/${templateId}`);
  },

  // Upload image for a template
  uploadTemplateImage: async (templateId: number, file: File): Promise<GameTemplate> => {
    const formData = new FormData();
    formData.append('file', file);
    
    const response: AxiosResponse<GameTemplate> = await apiClient.post(
      `/admin/templates/${templateId}/upload-image`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data;
  },
};

// Game Configuration API Functions
export const gameConfigurationAPI = {
  // Create a new game configuration
  createConfiguration: async (payload: CreateGameConfigurationPayload): Promise<GameConfiguration> => {
    const response: AxiosResponse<GameConfiguration> = await apiClient.post('/admin/game-configurations/', payload);
    return response.data;
  },

  // List all game configurations
  listConfigurations: async (params?: ListGameConfigurationsParams): Promise<GameConfiguration[]> => {
    const response: AxiosResponse<GameConfiguration[]> = await apiClient.get('/admin/game-configurations/', {
      params: params || {},
    });
    return response.data;
  },

  // Get games launched from a specific configuration
  getGamesFromConfiguration: async (configId: number, params?: ListGamesParams): Promise<Game[]> => {
    const response: AxiosResponse<Game[]> = await apiClient.get(`/admin/game-configurations/${configId}/games`, {
      params: params || {},
    });
    return response.data;
  },

  // Upload image for a game configuration
  uploadConfigurationImage: async (configId: number, file: File): Promise<GameConfiguration> => {
    const formData = new FormData();
    formData.append('file', file);
    
    const response: AxiosResponse<GameConfiguration> = await apiClient.post(
      `/admin/game-configurations/${configId}/upload-image`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data;
  },

  // Launch a game from a configuration
  launchGameFromConfiguration: async (configId: number, payload: LaunchGameFromConfigurationPayload): Promise<Game> => {
    const response: AxiosResponse<Game> = await apiClient.post(
      `/admin/games/launch-from-configuration/${configId}`,
      payload
    );
    return response.data;
  },

  // Delete a game configuration
  deleteConfiguration: async (configId: number): Promise<void> => {
    await apiClient.delete(`/admin/game-configurations/${configId}`);
  },
};

// User Management API Functions
export const userAPI = {
  // List users with optional filters
  listUsers: async (params?: ListUsersParams): Promise<PaginatedUsers> => {
    const response: AxiosResponse<PaginatedUsers> = await apiClient.get('/admin/users', {
      params: params || {},
    });
    return response.data;
  },

  // Get a single user by ID
  getUser: async (userId: number): Promise<User> => {
    const response: AxiosResponse<User> = await apiClient.get(`/admin/users/${userId}`);
    return response.data;
  },

  // Update user status (activate/deactivate)
  updateUserStatus: async (userId: number, payload: UpdateUserStatusPayload): Promise<User> => {
    const response: AxiosResponse<User> = await apiClient.put(`/admin/users/${userId}/status`, payload);
    return response.data;
  },

  // Update LMC user profile
  updateLMCProfile: async (userId: number, payload: UpdateLMCProfilePayload): Promise<User> => {
    const response: AxiosResponse<User> = await apiClient.put(`/admin/users/${userId}/lmc-profile`, payload);
    return response.data;
  },

  // Update Retailer user profile
  updateRetailerProfile: async (userId: number, payload: UpdateRetailerProfilePayload): Promise<User> => {
    const response: AxiosResponse<User> = await apiClient.put(`/admin/users/${userId}/retailer-profile`, payload);
    return response.data;
  },

  // Assign retailer to LMC
  assignRetailerToLMC: async (retailerUserId: number, payload: AssignRetailerToLMCPayload): Promise<User> => {
    const response: AxiosResponse<User> = await apiClient.put(`/admin/retailers/${retailerUserId}/assign-lmc`, payload);
    return response.data;
  },

  // Create a new retailer for an LMC
  createRetailerForLMC: async (lmcProfileId: number, payload: CreateRetailerForLMCPayload): Promise<RetailerProfile> => {
    const response: AxiosResponse<RetailerProfile> = await apiClient.post(`/admin/lmc/${lmcProfileId}/retailers`, payload);
    return response.data;
  },

  // Grant LMC role to user
  grantLMCRole: async (userId: number, payload: GrantLMCRolePayload): Promise<LMCProfile> => {
    const response: AxiosResponse<LMCProfile> = await apiClient.post(`/admin/users/${userId}/grant-lmc-role`, payload);
    return response.data;
  },

  // Grant Retailer role to user
  grantRetailerRole: async (userId: number, payload: GrantRetailerRolePayload): Promise<RetailerProfile> => {
    const response: AxiosResponse<RetailerProfile> = await apiClient.post(`/admin/users/${userId}/grant-retailer-role`, payload);
    return response.data;
  },

  // Update user password
  updateUserPassword: async (userId: number, payload: UpdateUserPasswordPayload): Promise<void> => {
    await apiClient.put(`/admin/users/${userId}/password`, payload);
  },

  // Ban a user
  banUser: async (userId: number, payload: BanUserPayload): Promise<User> => {
    const response: AxiosResponse<User> = await apiClient.post(`/admin/users/${userId}/ban`, payload);
    return response.data;
  },

  // Unban a user
  unbanUser: async (userId: number): Promise<User> => {
    const response: AxiosResponse<User> = await apiClient.post(`/admin/users/${userId}/unban`);
    return response.data;
  },

  // Get user wallet transactions
  getUserWalletTransactions: async (userId: number, params?: WalletTransactionParams): Promise<WalletTransaction[]> => {
    const response: AxiosResponse<WalletTransaction[]> = await apiClient.get(`/admin/users/${userId}/wallet/transactions`, {
      params: params || {},
    });
    return response.data;
  },

  // Get user activity feed
  getUserActivity: async (userId: number, params?: UserActivityParams): Promise<PaginatedUserActivity> => {
    const response: AxiosResponse<PaginatedUserActivity> = await apiClient.get(`/admin/users/${userId}/activity`, {
      params: params || {},
    });
    return response.data;
  },

  // Top-up user wallet
  topupUserWallet: async (userId: number, payload: WalletTopupPayload): Promise<WalletTransaction> => {
    const response: AxiosResponse<WalletTransaction> = await apiClient.post(`/admin/users/${userId}/wallet/topup`, payload);
    return response.data;
  },

  // Legacy methods for backward compatibility
  // Get LMCs specifically
  getLMCs: async (params?: Omit<ListUsersParams, 'role'>): Promise<User[]> => {
    const response: AxiosResponse<PaginatedUsers> = await apiClient.get('/admin/users', {
      params: { ...params, role: 'lmc' },
    });
    return response.data.items;
  },

  // Get all retailers
  getAllRetailers: async (params?: Omit<ListUsersParams, 'role'>): Promise<User[]> => {
    const response: AxiosResponse<PaginatedUsers> = await apiClient.get('/admin/users', {
      params: { ...params, role: 'retailer' },
    });
    return response.data.items;
  },

  // Get retailers for a specific LMC
  getLMCRetailers: async (lmcId: number): Promise<User[]> => {
    const response: AxiosResponse<PaginatedUsers> = await apiClient.get('/admin/users', {
      params: { role: 'retailer' },
    });
    // Filter retailers that belong to the specific LMC
    return response.data.items.filter((user: User) =>
      user.retailer_profile?.lmc_id === lmcId
    );
  },

  // Create a new LMC (legacy)
  createLMC: async (payload: CreateLMCPayload): Promise<User> => {
    const response: AxiosResponse<User> = await apiClient.post('/auth/signup/lmc', payload);
    return response.data;
  },

  // Create a new admin user
  createAdmin: async (payload: CreateAdminPayload): Promise<User> => {
    const response: AxiosResponse<User> = await apiClient.post('/super-admin/admins', payload);
    return response.data;
  },

  // Create a new super admin user
  createSuperAdmin: async (payload: CreateSuperAdminPayload): Promise<User> => {
    const response: AxiosResponse<User> = await apiClient.post('/super-admin/super-admins', payload);
    return response.data;
  },

  // Create a new support user
  createSupport: async (payload: CreateSupportPayload): Promise<User> => {
    const response: AxiosResponse<User> = await apiClient.post('/super-admin/support-users', payload);
    return response.data;
  },

  // Create a new system user
  createSystemUser: async (payload: CreateSupportPayload, role_name: string): Promise<User> => {
    const response: AxiosResponse<User> = await apiClient.post(`/super-admin/users?role_name=${role_name}`, payload);
    return response.data;
  },

  // Get unapproved users
  getUnapprovedUsers: async (params?: { skip?: number; limit?: number }): Promise<User[]> => {
    const response: AxiosResponse<User[]> = await apiClient.get('/admin/unapproved-users', {
      params: params || {},
    });
    return response.data;
  },

  // Approve a user
  approveUser: async (userId: number): Promise<User> => {
    const response: AxiosResponse<User> = await apiClient.post(`/admin/users/${userId}/approve`);
    return response.data;
  },

  // Get regions
  getRegions: async (): Promise<Region[]> => {
    const response: AxiosResponse<Region[]> = await apiClient.get('/super-admin/regions');
    return response.data;
  },

  // Get markets
  getMarkets: async (params?: { region_id?: number; is_active?: boolean }): Promise<Market[]> => {
    const response: AxiosResponse<Market[]> = await apiClient.get('/super-admin/markets', {
      params: params || { is_active: true },
    });
    return response.data;
  },
};

// Search API Functions
export const searchAPI = {
  // Search LMCs and Retailers
  searchLmcRetailers: async (params?: SearchLmcRetailersParams): Promise<SearchLmcRetailersResponse> => {
    const response: AxiosResponse<SearchLmcRetailersResponse> = await apiClient.get('/admin/search/lmc-retailers', {
      params: params || {},
    });
    return response.data;
  },
};

// Financial Management API Functions
export const financialAPI = {
  // Top-up user wallet
  topupWallet: async (userId: number, payload: WalletTopupPayload): Promise<WalletTransaction> => {
    const response: AxiosResponse<WalletTransaction> = await apiClient.post(`/admin/users/${userId}/wallet/topup`, payload);
    return response.data;
  },

  // Trigger commission payout job
  triggerCommissionPayout: async (): Promise<CommissionPayoutResponse> => {
    const response: AxiosResponse<CommissionPayoutResponse> = await apiClient.post('/admin/commissions/trigger-payout-job');
    return response.data;
  },

  // Get all commission payouts
  getCommissionPayouts: async (params?: { skip?: number; limit?: number }): Promise<PaginatedWalletTransactions> => {
    const response: AxiosResponse<PaginatedWalletTransactions> = await apiClient.get('/admin/commissions/payout-history', {
      params: params || {},
    });
    return response.data;
  },

  // Cash Payouts - Create new payout request
  createCashPayout: async (payload: CashPayoutCreateRequest): Promise<CashPayout> => {
    const response: AxiosResponse<CashPayout> = await apiClient.post('/admin/cash-payouts', payload);
    return response.data;
  },

  // Cash Payouts - List all payouts with optional filters
  getCashPayouts: async (params?: CashPayoutListParams): Promise<PaginatedCashPayouts> => {
    const response: AxiosResponse<PaginatedCashPayouts> = await apiClient.get('/admin/cash-payouts', {
      params: params || {},
    });
    return response.data;
  },

  // Cash Payouts - Get single payout details
  getCashPayoutById: async (id: number): Promise<CashPayout> => {
    const response: AxiosResponse<CashPayout> = await apiClient.get(`/admin/cash-payouts/${id}`);
    return response.data;
  },

  // Cash Payouts - First level approval
  approveCashPayoutLevel1: async (id: number, payload?: CashPayoutApproveRequest): Promise<CashPayout> => {
    const response: AxiosResponse<CashPayout> = await apiClient.post(`/admin/cash-payouts/${id}/approve`, payload || {});
    return response.data;
  },

  // Cash Payouts - Second level approval (different user required)
  approveCashPayoutLevel2: async (id: number, payload?: CashPayoutApproveRequest): Promise<CashPayout> => {
    const response: AxiosResponse<CashPayout> = await apiClient.post(`/admin/cash-payouts/${id}/approve-final`, payload || {});
    return response.data;
  },

  // Cash Payouts - Reject payout request
  rejectCashPayout: async (id: number, payload: CashPayoutRejectRequest): Promise<CashPayout> => {
    const response: AxiosResponse<CashPayout> = await apiClient.post(`/admin/cash-payouts/${id}/reject`, payload);
    return response.data;
  },

  // Cash Payouts - Process payment (partial or full)
  processCashPayoutPayment: async (id: number, payload: CashPayoutPaymentRequest): Promise<CashPayout> => {
    const response: AxiosResponse<CashPayout> = await apiClient.post(`/admin/cash-payouts/${id}/pay-partial`, payload);
    return response.data;
  },
};

// --- Monthly Commission Payslips (Phase 3) ---
export interface CommissionPayslip {
  id: number;
  recipient_user_id: number;
  recipient_type: 'lmc' | 'retailer';
  period_year: number;
  period_month: number;
  gross_commission: string;
  total_fees: string;
  fee_breakdown?: string | null;
  carry_forward_in: string;
  net_payable: string;
  carry_forward_out: string;
  destination: 'wallet' | 'external_gateway';
  status: 'draft' | 'processing' | 'paid' | 'failed';
  paid_at?: string | null;
  region_id?: number | null;
  momo_number?: string | null;
  bank_name?: string | null;
  created_at?: string | null;
}

export interface CommissionFee {
  id: number;
  name: string;
  fee_type: 'flat' | 'percentage';
  value: string;
  applies_to: 'lmc' | 'retailer' | 'both';
  is_active: boolean;
  description?: string | null;
}

export interface ProcessMonthResult {
  year: number;
  month: number;
  payslips_created: number;
  settled_to_wallet: number;
  awaiting_momo_disbursement: number;
  skipped_existing: number;
}

export const payslipAPI = {
  processMonth: async (year: number, month: number): Promise<ProcessMonthResult> => {
    const response = await apiClient.post('/admin/commission/process-month', { year, month });
    return response.data;
  },
  listPayslips: async (params?: { year?: number; month?: number; recipient_type?: string; region_id?: number; status?: string }): Promise<CommissionPayslip[]> => {
    const response = await apiClient.get('/admin/commission/payslips', { params: params || {} });
    return response.data;
  },
  statement: async (params: { year: number; month: number; region_id?: number; recipient_type?: string }): Promise<CommissionPayslip[]> => {
    const response = await apiClient.get('/admin/commission/statement', { params });
    return response.data;
  },
  negatives: async (params?: { year?: number; month?: number; region_id?: number }): Promise<CommissionPayslip[]> => {
    const response = await apiClient.get('/admin/commission/negatives', { params: params || {} });
    return response.data;
  },
  payPayslip: async (payslipId: number): Promise<{ queued: boolean; payslip_id: number }> => {
    const response = await apiClient.post(`/admin/commission/payslips/${payslipId}/pay`);
    return response.data;
  },
  payMonth: async (year: number, month: number): Promise<{ queued: number; year: number; month: number }> => {
    const response = await apiClient.post('/admin/commission/pay-month', { year, month });
    return response.data;
  },
  listFees: async (): Promise<CommissionFee[]> => {
    const response = await apiClient.get('/admin/commission/fees');
    return response.data;
  },
  createFee: async (payload: Omit<CommissionFee, 'id'>): Promise<CommissionFee> => {
    const response = await apiClient.post('/admin/commission/fees', payload);
    return response.data;
  },
  updateFee: async (id: number, payload: Partial<Omit<CommissionFee, 'id'>>): Promise<CommissionFee> => {
    const response = await apiClient.put(`/admin/commission/fees/${id}`, payload);
    return response.data;
  },
};

// Ticket Management API Functions
export const ticketAPI = {
  // Cancel a ticket
  cancelTicket: async (ticketId: number): Promise<TicketActionResponse> => {
    const response: AxiosResponse<TicketActionResponse> = await apiClient.put(`/admin/tickets/${ticketId}/cancel`);
    return response.data;
  },

  // Ban a ticket
  banTicket: async (ticketPublicId: string, payload: TicketBanPayload): Promise<TicketActionResponse> => {
    const response: AxiosResponse<TicketActionResponse> = await apiClient.put(`/admin/tickets/${ticketPublicId}/ban`, payload);
    return response.data;
  },

  // Unban a ticket
  unbanTicket: async (ticketPublicId: string): Promise<TicketActionResponse> => {
    const response: AxiosResponse<TicketActionResponse> = await apiClient.put(`/admin/tickets/${ticketPublicId}/unban`);
    return response.data;
  },

  // List banned tickets
  getBannedTickets: async (params?: BannedTicketListParams): Promise<BannedTicketListResponse> => {
    const response: AxiosResponse<BannedTicketListResponse> = await apiClient.get('/admin/tickets/banned', {
      params,
    });
    return response.data;
  },
};

// Game Management API Functions (additional)
export const gameManagementAPI = {
  // Enter winning numbers (two-step process)
  enterWinningNumbers: async (gameId: number, payload: EnterWinningNumbersPayload): Promise<Game> => {
    const response: AxiosResponse<Game> = await apiClient.post(`/admin/games/${gameId}/winning-numbers`, payload);
    return response.data;
  },
};

// Draw Management API Functions
export const drawAPI = {
  // Create a new draw for a specific game
  createDraw: async (gameId: number, payload: CreateDrawPayload): Promise<Draw> => {
    const response: AxiosResponse<Draw> = await apiClient.post(`/admin/games/${gameId}/draws`, payload);
    return response.data;
  },

  // Get details for a single draw
  getDrawDetails: async (drawId: number): Promise<Draw> => {
    const response: AxiosResponse<Draw> = await apiClient.get(`/admin/games/draws/${drawId}`);
    return response.data;
  },

  // List all draws for a specific game
  listDrawsForGame: async (gameId: number): Promise<Draw[]> => {
    const response: AxiosResponse<Draw[]> = await apiClient.get(`/admin/games/${gameId}/draws`);
    return response.data;
  },

  // Enter winning numbers for a draw
  enterWinningNumbers: async (drawId: number, payload: EnterWinningNumbersPayload): Promise<Draw> => {
    const response: AxiosResponse<Draw> = await apiClient.post(`/admin/games/${drawId}/enter-winning-numbers`, payload);
    return response.data;
  },
};

// Shika Transaction Fees Types
export interface ShikaTransactionFeeItem {
  id: number;
  correlation_id: string;
  fee_type: 'deposit' | 'withdrawal' | 'reload_service_fee' | 'inter_wallet_transfer' | 'vat';
  original_transaction_id: string;
  original_amount: string;
  fee_percentage: string;
  fee_amount: string;
  net_amount: string | null;
  status: 'pending' | 'charged' | 'failed' | 'skipped';
  attempts: number;
  last_error: string | null;
  shika_charge_id: string | null;
  shika_balance_after: string | null;
  retailer_user_id: number;
  wallet_transaction_id: number;
  ticket_id: number | null;
  charged_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ShikaTransactionFeesReport {
  total: number;
  page: number;
  page_size: number;
  items: ShikaTransactionFeeItem[];
}

export interface ShikaTransactionFeesParams {
  fee_type?: 'deposit' | 'withdrawal' | 'reload_service_fee' | 'inter_wallet_transfer' | 'vat' | null;
  status?: 'pending' | 'charged' | 'failed' | 'skipped' | null;
  start_date?: string | null;
  end_date?: string | null;
  retailer_user_id?: number | null;
  page?: number;
  page_size?: number;
}

export interface ShikaTransactionFeeTypeBreakdown {
  count: number;
  total_original_amount: string;
  total_net_amount: string;
  total_fee_charged: string;
  charged_count: number;
  failed_count: number;
  skipped_count: number;
  pending_count: number;
}

export interface ShikaTransactionFeesSummary {
  period_start: string | null;
  period_end: string | null;
  deposit_fees: ShikaTransactionFeeTypeBreakdown;
  withdrawal_fees: ShikaTransactionFeeTypeBreakdown;
  reload_service_fees: ShikaTransactionFeeTypeBreakdown;
  inter_wallet_transfer_fees: ShikaTransactionFeeTypeBreakdown;
  vat_fees: ShikaTransactionFeeTypeBreakdown;
  grand_total_fees_charged: string;
  current_deposit_fee_percentage: string;
  current_withdrawal_fee_percentage: string;
  current_inter_wallet_fee_percentage: string;
  current_shika_creators_charge_percentage: string;
  current_vat_percentage: string;
  generated_at: string;
}

export interface ShikaTransactionFeesSummaryParams {
  start_date?: string | null;
  end_date?: string | null;
  fee_type?: 'deposit' | 'withdrawal' | 'reload_service_fee' | 'inter_wallet_transfer' | 'vat' | null;
}

// Reloaded Wins types
export interface ReloadedWinsParams {
  start_date?: string;
  end_date?: string;
}

export interface ReloadedWinsSummaryItem {
  lmc_id: number;
  lmc_public_id: string;
  lmc_business_name: string;
  total_reloaded: string;
  reload_count: number;
}

export interface ReloadedWinsSummary {
  total_reloaded: string;
  reload_count: number;
  items: ReloadedWinsSummaryItem[];
}

export interface ReloadedWinsDetailParams {
  start_date?: string;
  end_date?: string;
  lmc_id?: number;
  retailer_id?: number;
  skip?: number;
  limit?: number;
}

export interface ReloadedWinsDetailItem {
  transaction_id: number;
  amount: string;
  created_at: string;
  retailer_id: number;
  retailer_public_id: string;
  retailer_name: string;
  lmc_id: number;
  lmc_public_id: string;
  lmc_business_name: string;
}

export interface ReloadedWinsDetailResponse {
  total: number;
  items: ReloadedWinsDetailItem[];
}

// Reports API Functions
export const reportsAPI = {
  // Admin Reports
  getGameActivity: async (params?: DateRangeParams): Promise<GameActivityReport[]> => {
    const response: AxiosResponse<GameActivityReport[]> = await apiClient.get('/admin/reports/game-activity', {
      params,
    });
    return response.data;
  },

  getLMCPerformance: async (params?: DateRangeParams & PaginationParams): Promise<LMCPerformanceReport> => {
    const response: AxiosResponse<LMCPerformanceReport> = await apiClient.get('/admin/reports/lmc-performance', {
      params,
    });
    return response.data;
  },

  getDetailedLMCPerformance: async (lmcId: number, params?: DateRangeParams): Promise<DetailedLMCPerformance> => {
    const response: AxiosResponse<DetailedLMCPerformance> = await apiClient.get(`/admin/reports/lmc-performance/${lmcId}`, {
      params,
    });
    return response.data;
  },

  getBannedTickets: async (params?: PaginationParams): Promise<BannedTicketsReport> => {
    const response: AxiosResponse<BannedTicketsReport> = await apiClient.get('/admin/reports/banned-tickets', {
      params,
    });
    return response.data;
  },

  getLiveGameSales: async (params?: LiveGameSalesParams): Promise<LiveGameSalesReport> => {
    const response: AxiosResponse<LiveGameSalesReport> = await apiClient.get('/admin/reports/live-game-sales', {
      params,
    });
    return response.data;
  },

  // Export live game sales as CSV
  exportLiveGameSalesCSV: async (): Promise<void> => {
    const response = await apiClient.get('/admin/reports/live-game-sales', {
      params: { export_csv: true },
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `live-game-sales-report-${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  // Retailer bonuses summary report
  getRetailerBonusesSummary: async (params?: RetailerBonusesParams): Promise<RetailerBonusesSummary> => {
    const response: AxiosResponse<RetailerBonusesSummary> = await apiClient.get('/admin/reports/retailer-bonuses', {
      params,
    });
    return response.data;
  },

  // Retailer bonuses drilldown
  getRetailerBonusesDrilldown: async (retailerUserId: number, params?: RetailerBonusesParams): Promise<RetailerBonusesDrilldown> => {
    const response: AxiosResponse<RetailerBonusesDrilldown> = await apiClient.get(`/admin/reports/retailer-bonuses/${retailerUserId}`, {
      params,
    });
    return response.data;
  },
  
  // Export live game sales as XLSX
  exportLiveGameSalesXLSX: async (): Promise<void> => {
    const response = await apiClient.get('/admin/reports/live-game-sales', {
      params: { export_xlsx: true },
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `live-game-sales-report-${Date.now()}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  getDetailedDrawAccounting: async (params: DetailedDrawAccountingParams): Promise<DetailedDrawAccountingReport> => {
    const response: AxiosResponse<DetailedDrawAccountingReport> = await apiClient.get('/admin/reports/detailed-draw-accounting', {
      params,
    });
    return response.data;
  },

  // Export detailed draw accounting as CSV
  exportDetailedDrawAccountingCSV: async (params: Omit<DetailedDrawAccountingParams, 'skip' | 'limit' | 'export_xlsx'>): Promise<void> => {
    const response = await apiClient.get('/admin/reports/detailed-draw-accounting', {
      params: { ...params, export_csv: true },
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `detailed-draw-accounting-${params.date || 'report'}-${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  // Export detailed draw accounting as XLSX
  exportDetailedDrawAccountingXLSX: async (params: Omit<DetailedDrawAccountingParams, 'skip' | 'limit' | 'export_csv'>): Promise<void> => {
    const response = await apiClient.get('/admin/reports/detailed-draw-accounting', {
      params: { ...params, export_xlsx: true },
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `detailed-draw-accounting-${params.date || 'report'}-${Date.now()}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  getMultiDrawAccounting: async (params: MultiDrawAccountingParams): Promise<MultiDrawAccountingReport> => {
    const response: AxiosResponse<MultiDrawAccountingReport> = await apiClient.get('/admin/reports/multi-draw-accounting', {
      params,
    });
    return response.data;
  },

  // Export multi-draw accounting as CSV
  exportMultiDrawAccountingCSV: async (params: Omit<MultiDrawAccountingParams, 'skip' | 'limit' | 'export_xlsx' | 'export_pdf'>): Promise<void> => {
    const response = await apiClient.get('/admin/reports/multi-draw-accounting', {
      params: { ...params, export_csv: true },
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `multi-draw-accounting-${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  // Export multi-draw accounting as XLSX
  exportMultiDrawAccountingXLSX: async (params: Omit<MultiDrawAccountingParams, 'skip' | 'limit' | 'export_csv' | 'export_pdf'>): Promise<void> => {
    const response = await apiClient.get('/admin/reports/multi-draw-accounting', {
      params: { ...params, export_xlsx: true },
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `multi-draw-accounting-${Date.now()}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  // Export multi-draw accounting as PDF
  exportMultiDrawAccountingPDF: async (params: Omit<MultiDrawAccountingParams, 'skip' | 'limit' | 'export_csv' | 'export_xlsx'>): Promise<void> => {
    const response = await apiClient.get('/admin/reports/multi-draw-accounting', {
      params: { ...params, export_pdf: true },
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'application/pdf' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `multi-draw-accounting-${Date.now()}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  getPayoutReconciliation: async (params?: DateRangeParams & PaginationParams): Promise<PayoutReconciliationReport> => {
    const response: AxiosResponse<PayoutReconciliationReport> = await apiClient.get('/admin/reports/payout-reconciliation', {
      params,
    });
    return response.data;
  },

  getMonetaryTransactions: async (params?: DateRangeParams & PaginationParams): Promise<MonetaryTransactionsReport> => {
    const response: AxiosResponse<MonetaryTransactionsReport> = await apiClient.get('/admin/reports/monetary-transactions', {
      params,
    });
    return response.data;
  },

  getCashTopups: async (params?: DateRangeParams & PaginationParams): Promise<CashTopupsReport> => {
    const response: AxiosResponse<CashTopupsReport> = await apiClient.get('/admin/reports/cash-topups', {
      params,
    });
    return response.data;
  },

  getFinancialActivity: async (params?: DateRangeParams): Promise<FinancialActivityReport> => {
    const response: AxiosResponse<FinancialActivityReport> = await apiClient.get('/admin/reports/financial-activity', {
      params,
    });
    return response.data;
  },

  // LMC Reports (for LMC users)
  getLMCSalesSummary: async (params?: DateRangeParams): Promise<LMCSalesSummary> => {
    const response: AxiosResponse<LMCSalesSummary> = await apiClient.get('/lmc/reports/sales-summary', {
      params,
    });
    return response.data;
  },

  getLMCCommissionSummary: async (params?: DateRangeParams & PaginationParams): Promise<LMCCommissionReport> => {
    const response: AxiosResponse<LMCCommissionReport> = await apiClient.get('/lmc/reports/commission-summary', {
      params,
    });
    return response.data;
  },

  getSingleRetailerSales: async (retailerUserId: number, params?: DateRangeParams): Promise<SingleRetailerSalesReport> => {
    const response: AxiosResponse<SingleRetailerSalesReport> = await apiClient.get(`/lmc/reports/retailer/${retailerUserId}/sales`, {
      params,
    });
    return response.data;
  },

  getActiveRetailers: async (params?: PaginationParams & { export_csv?: boolean; export_xlsx?: boolean }): Promise<ActiveRetailersReport> => {
    const response: AxiosResponse<ActiveRetailersReport> = await apiClient.get('/admin/reports/active-retailers', {
      params,
    });
    return response.data;
  },

  getLMCCommissionPayouts: async (params?: DateRangeParams & PaginationParams & { export_csv?: boolean; export_xlsx?: boolean }): Promise<LMCCommissionPayoutReport> => {
    const response: AxiosResponse<LMCCommissionPayoutReport> = await apiClient.get('/admin/reports/lmc-commissions', {
      params,
    });
    return response.data;
  },

  // Find draws by game template and closing date (existing function)
  getDrawsByClosingDate: async (params: DrawsByClosingDateParams): Promise<Draw[]> => {
    const response: AxiosResponse<Draw[]> = await apiClient.get('/admin/reports/draws-by-closing-date', {
      params,
    });
    return response.data;
  },

  // Get game statistics
  getGameStatistics: async (gameId: number): Promise<GameStatistics> => {
    const response: AxiosResponse<GameStatistics> = await apiClient.get(`/admin/reports/games/${gameId}/statistics`);
    return response.data;
  },

  // Get company-wide financial report
  getCompanyReport: async (params?: CompanyReportParams): Promise<CompanyReport> => {
    const response: AxiosResponse<CompanyReport> = await apiClient.get('/admin/reports/company-report', {
      params,
    });
    return response.data;
  },

  // Bonus tiers
  listBonusTiers: async (): Promise<BonusTier[]> => {
    const response: AxiosResponse<BonusTier[]> = await apiClient.get('/api/admin/bonus-tiers/');
    return response.data;
  },

  updateBonusTier: async (tierId: number | string, payload: Partial<BonusTier>): Promise<BonusTier> => {
    const response: AxiosResponse<BonusTier> = await apiClient.put(`/api/admin/bonus-tiers/${tierId}`, payload);
    return response.data;
  },

  // Export company report as CSV
  exportCompanyReportCSV: async (params?: Omit<CompanyReportParams, 'export_xlsx' | 'export_pdf'>): Promise<void> => {
    const response = await apiClient.get('/admin/reports/company-report', {
      params: { ...params, export_csv: true },
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `company-report-${params?.start_date || 'all'}-to-${params?.end_date || 'now'}-${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  // Export company report as XLSX
  exportCompanyReportXLSX: async (params?: Omit<CompanyReportParams, 'export_csv' | 'export_pdf'>): Promise<void> => {
    const response = await apiClient.get('/admin/reports/company-report', {
      params: { ...params, export_xlsx: true },
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `company-report-${params?.start_date || 'all'}-to-${params?.end_date || 'now'}-${Date.now()}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  // Export company report as PDF
  exportCompanyReportPDF: async (params?: Omit<CompanyReportParams, 'export_csv' | 'export_xlsx'>): Promise<void> => {
    const response = await apiClient.get('/admin/reports/company-report', {
      params: { ...params, export_pdf: true },
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'application/pdf' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `company-report-${params?.start_date || 'all'}-to-${params?.end_date || 'now'}-${Date.now()}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  // Get wins per product report
  getWinsPerProduct: async (params?: WinsPerProductParams): Promise<WinsPerProductReport> => {
    const response: AxiosResponse<WinsPerProductReport> = await apiClient.get('/admin/reports/wins-per-product', {
      params,
    });
    return response.data;
  },

  // Export wins per product as CSV
  exportWinsPerProductCSV: async (params?: Omit<WinsPerProductParams, 'skip' | 'limit' | 'export_xlsx' | 'export_pdf'>): Promise<void> => {
    const response = await apiClient.get('/admin/reports/wins-per-product', {
      params: { ...params, export_csv: true },
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `wins-per-product-${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  // Export wins per product as XLSX
  exportWinsPerProductXLSX: async (params?: Omit<WinsPerProductParams, 'skip' | 'limit' | 'export_csv' | 'export_pdf'>): Promise<void> => {
    const response = await apiClient.get('/admin/reports/wins-per-product', {
      params: { ...params, export_xlsx: true },
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `wins-per-product-${Date.now()}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  // Export wins per product as PDF
  exportWinsPerProductPDF: async (params?: Omit<WinsPerProductParams, 'skip' | 'limit' | 'export_csv' | 'export_xlsx'>): Promise<void> => {
    const response = await apiClient.get('/admin/reports/wins-per-product', {
      params: { ...params, export_pdf: true },
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'application/pdf' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `wins-per-product-${Date.now()}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  // Get wins per period report
  getWinsPerPeriod: async (params: WinsPerPeriodParams): Promise<WinsPerPeriodReport> => {
    const response: AxiosResponse<WinsPerPeriodReport> = await apiClient.get('/admin/reports/wins-per-period', {
      params,
    });
    return response.data;
  },

  // Export wins per period as CSV
  exportWinsPerPeriodCSV: async (params: Omit<WinsPerPeriodParams, 'skip' | 'limit' | 'export_xlsx' | 'export_pdf'>): Promise<void> => {
    const response = await apiClient.get('/admin/reports/wins-per-period', {
      params: { ...params, export_csv: true },
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `wins-per-period-${params.start_date}-to-${params.end_date}-${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  // Export wins per period as XLSX
  exportWinsPerPeriodXLSX: async (params: Omit<WinsPerPeriodParams, 'skip' | 'limit' | 'export_csv' | 'export_pdf'>): Promise<void> => {
    const response = await apiClient.get('/admin/reports/wins-per-period', {
      params: { ...params, export_xlsx: true },
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `wins-per-period-${params.start_date}-to-${params.end_date}-${Date.now()}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  // Export wins per period as PDF
  exportWinsPerPeriodPDF: async (params: Omit<WinsPerPeriodParams, 'skip' | 'limit' | 'export_csv' | 'export_xlsx'>): Promise<void> => {
    const response = await apiClient.get('/admin/reports/wins-per-period', {
      params: { ...params, export_pdf: true },
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'application/pdf' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `wins-per-period-${params.start_date}-to-${params.end_date}-${Date.now()}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  // Get sales per product report
  getSalesPerProduct: async (params?: SalesPerProductParams): Promise<SalesPerProductReport> => {
    const response: AxiosResponse<SalesPerProductReport> = await apiClient.get('/admin/reports/sales-per-product', {
      params,
    });
    return response.data;
  },

  // Export sales per product as CSV
  exportSalesPerProductCSV: async (params?: Omit<SalesPerProductParams, 'skip' | 'limit' | 'export_xlsx' | 'export_pdf'>): Promise<void> => {
    const response = await apiClient.get('/admin/reports/sales-per-product', {
      params: { ...params, export_csv: true },
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sales-per-product-${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  // Export sales per product as XLSX
  exportSalesPerProductXLSX: async (params?: Omit<SalesPerProductParams, 'skip' | 'limit' | 'export_csv' | 'export_pdf'>): Promise<void> => {
    const response = await apiClient.get('/admin/reports/sales-per-product', {
      params: { ...params, export_xlsx: true },
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sales-per-product-${Date.now()}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  // Export sales per product as PDF
  exportSalesPerProductPDF: async (params?: Omit<SalesPerProductParams, 'skip' | 'limit' | 'export_csv' | 'export_xlsx'>): Promise<void> => {
    const response = await apiClient.get('/admin/reports/sales-per-product', {
      params: { ...params, export_pdf: true },
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'application/pdf' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sales-per-product-${Date.now()}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  // Get sales per day report
  getSalesPerDay: async (params: SalesPerDayParams): Promise<SalesPerDayReport> => {
    const response: AxiosResponse<SalesPerDayReport> = await apiClient.get('/admin/reports/sales-per-day', {
      params,
    });
    return response.data;
  },

  // Export sales per day as CSV
  exportSalesPerDayCSV: async (params: Omit<SalesPerDayParams, 'skip' | 'limit' | 'export_xlsx' | 'export_pdf'>): Promise<void> => {
    const response = await apiClient.get('/admin/reports/sales-per-day', {
      params: { ...params, export_csv: true },
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sales-per-day-${params.start_date}-to-${params.end_date}-${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  // Export sales per day as XLSX
  exportSalesPerDayXLSX: async (params: Omit<SalesPerDayParams, 'skip' | 'limit' | 'export_csv' | 'export_pdf'>): Promise<void> => {
    const response = await apiClient.get('/admin/reports/sales-per-day', {
      params: { ...params, export_xlsx: true },
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sales-per-day-${params.start_date}-to-${params.end_date}-${Date.now()}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  // Export sales per day as PDF
  exportSalesPerDayPDF: async (params: Omit<SalesPerDayParams, 'skip' | 'limit' | 'export_csv' | 'export_xlsx'>): Promise<void> => {
    const response = await apiClient.get('/admin/reports/sales-per-day', {
      params: { ...params, export_pdf: true },
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'application/pdf' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sales-per-day-${params.start_date}-to-${params.end_date}-${Date.now()}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  // Get sales per product summary only (no pagination)
  getSalesPerProductSummary: async (params?: Omit<SalesPerProductParams, 'skip' | 'limit'>): Promise<SalesPerProductSummary[]> => {
    const response: AxiosResponse<SalesPerProductSummary[]> = await apiClient.get('/admin/reports/sales-per-product/summary', {
      params,
    });
    return response.data;
  },

  // Get sales per day summary only (no pagination)
  getSalesPerDaySummary: async (params: Omit<SalesPerDayParams, 'skip' | 'limit'>): Promise<SalesPerDaySummary[]> => {
    const response: AxiosResponse<SalesPerDaySummary[]> = await apiClient.get('/admin/reports/sales-per-day/summary', {
      params,
    });
    return response.data;
  },

  // Get draw analysis report
  getDrawAnalysis: async (params?: DrawAnalysisParams): Promise<DrawAnalysisReport> => {
    const response: AxiosResponse<DrawAnalysisReport> = await apiClient.get('/admin/reports/draw-analysis', {
      params,
    });
    return response.data;
  },

  // Export draw analysis as CSV
  exportDrawAnalysisCSV: async (params?: Omit<DrawAnalysisParams, 'skip' | 'limit' | 'export_xlsx' | 'export_pdf'>): Promise<void> => {
    const response = await apiClient.get('/admin/reports/draw-analysis', {
      params: { ...params, export_csv: true },
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `draw-analysis-${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  // Export draw analysis as XLSX
  exportDrawAnalysisXLSX: async (params?: Omit<DrawAnalysisParams, 'skip' | 'limit' | 'export_csv' | 'export_pdf'>): Promise<void> => {
    const response = await apiClient.get('/admin/reports/draw-analysis', {
      params: { ...params, export_xlsx: true },
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `draw-analysis-${Date.now()}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  // Export draw analysis as PDF
  exportDrawAnalysisPDF: async (params?: Omit<DrawAnalysisParams, 'skip' | 'limit' | 'export_csv' | 'export_xlsx'>): Promise<void> => {
    const response = await apiClient.get('/admin/reports/draw-analysis', {
      params: { ...params, export_pdf: true },
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'application/pdf' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `draw-analysis-${Date.now()}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  // Unclaimed Prizes Report APIs
  getUnclaimedSummary: async (params?: UnclaimedSummaryParams): Promise<UnclaimedSummaryReport> => {
    const response: AxiosResponse<UnclaimedSummaryReport> = await apiClient.get('/admin/reports/unclaimed-summary', {
      params: params || {},
    });
    return response.data;
  },

  exportUnclaimedSummaryCSV: async (params?: Omit<UnclaimedSummaryParams, 'skip' | 'limit' | 'export_xlsx' | 'export_pdf'>): Promise<void> => {
    const response = await apiClient.get('/admin/reports/unclaimed-summary', {
      params: { ...params, export_csv: true },
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `unclaimed-summary-${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  exportUnclaimedSummaryXLSX: async (params?: Omit<UnclaimedSummaryParams, 'skip' | 'limit' | 'export_csv' | 'export_pdf'>): Promise<void> => {
    const response = await apiClient.get('/admin/reports/unclaimed-summary', {
      params: { ...params, export_xlsx: true },
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `unclaimed-summary-${Date.now()}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  exportUnclaimedSummaryPDF: async (params?: Omit<UnclaimedSummaryParams, 'skip' | 'limit' | 'export_csv' | 'export_xlsx'>): Promise<void> => {
    const response = await apiClient.get('/admin/reports/unclaimed-summary', {
      params: { ...params, export_pdf: true },
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'application/pdf' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `unclaimed-summary-${Date.now()}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  getUnclaimedDetailed: async (params?: UnclaimedDetailedParams): Promise<UnclaimedDetailedReport> => {
    const response: AxiosResponse<UnclaimedDetailedReport> = await apiClient.get('/admin/reports/unclaimed-detailed', {
      params: params || {},
    });
    return response.data;
  },

  exportUnclaimedDetailedCSV: async (params?: Omit<UnclaimedDetailedParams, 'skip' | 'limit' | 'export_xlsx' | 'export_pdf'>): Promise<void> => {
    const response = await apiClient.get('/admin/reports/unclaimed-detailed', {
      params: { ...params, export_csv: true },
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `unclaimed-detailed-${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  exportUnclaimedDetailedXLSX: async (params?: Omit<UnclaimedDetailedParams, 'skip' | 'limit' | 'export_csv' | 'export_pdf'>): Promise<void> => {
    const response = await apiClient.get('/admin/reports/unclaimed-detailed', {
      params: { ...params, export_xlsx: true },
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `unclaimed-detailed-${Date.now()}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  exportUnclaimedDetailedPDF: async (params?: Omit<UnclaimedDetailedParams, 'skip' | 'limit' | 'export_csv' | 'export_xlsx'>): Promise<void> => {
    const response = await apiClient.get('/admin/reports/unclaimed-detailed', {
      params: { ...params, export_pdf: true },
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'application/pdf' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `unclaimed-detailed-${Date.now()}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  // Collection Report APIs
  getLmcWiseCollection: async (params?: LmcWiseCollectionParams): Promise<LmcWiseCollectionReport> => {
    const response: AxiosResponse<LmcWiseCollectionReport> = await apiClient.get('/admin/reports/collection/lmc-wise', {
      params: params || {},
    });
    return response.data;
  },

  getBankWiseCollection: async (params?: BankWiseCollectionParams): Promise<BankWiseCollectionReport> => {
    const response: AxiosResponse<BankWiseCollectionReport> = await apiClient.get('/admin/reports/collection/bank-wise', {
      params: params || {},
    });
    return response.data;
  },

  getDetailedCollection: async (params: DetailedCollectionParams): Promise<DetailedCollectionReport> => {
    const response: AxiosResponse<DetailedCollectionReport> = await apiClient.get('/admin/reports/collection/detailed', {
      params,
    });
    return response.data;
  },

  // Export LMC-wise Collection as CSV
  exportLmcWiseCollectionCSV: async (params?: Omit<LmcWiseCollectionParams, 'skip' | 'limit' | 'export_xlsx' | 'export_pdf'>): Promise<void> => {
    const response = await apiClient.get('/admin/reports/collection/lmc-wise', {
      params: { ...params, export_csv: true },
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `lmc-wise-collection-${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  // Export LMC-wise Collection as XLSX
  exportLmcWiseCollectionXLSX: async (params?: Omit<LmcWiseCollectionParams, 'skip' | 'limit' | 'export_csv' | 'export_pdf'>): Promise<void> => {
    const response = await apiClient.get('/admin/reports/collection/lmc-wise', {
      params: { ...params, export_xlsx: true },
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `lmc-wise-collection-${Date.now()}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  // Export LMC-wise Collection as PDF
  exportLmcWiseCollectionPDF: async (params?: Omit<LmcWiseCollectionParams, 'skip' | 'limit' | 'export_csv' | 'export_xlsx'>): Promise<void> => {
    const response = await apiClient.get('/admin/reports/collection/lmc-wise', {
      params: { ...params, export_pdf: true },
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'application/pdf' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `lmc-wise-collection-${Date.now()}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  // Export Bank-wise Collection as CSV
  exportBankWiseCollectionCSV: async (params?: Omit<BankWiseCollectionParams, 'skip' | 'limit' | 'export_xlsx' | 'export_pdf'>): Promise<void> => {
    const response = await apiClient.get('/admin/reports/collection/bank-wise', {
      params: { ...params, export_csv: true },
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `bank-wise-collection-${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  // Export Bank-wise Collection as XLSX
  exportBankWiseCollectionXLSX: async (params?: Omit<BankWiseCollectionParams, 'skip' | 'limit' | 'export_csv' | 'export_pdf'>): Promise<void> => {
    const response = await apiClient.get('/admin/reports/collection/bank-wise', {
      params: { ...params, export_xlsx: true },
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `bank-wise-collection-${Date.now()}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  // Export Bank-wise Collection as PDF
  exportBankWiseCollectionPDF: async (params?: Omit<BankWiseCollectionParams, 'skip' | 'limit' | 'export_csv' | 'export_xlsx'>): Promise<void> => {
    const response = await apiClient.get('/admin/reports/collection/bank-wise', {
      params: { ...params, export_pdf: true },
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'application/pdf' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `bank-wise-collection-${Date.now()}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  // Export Detailed Collection as CSV
  exportDetailedCollectionCSV: async (params: Omit<DetailedCollectionParams, 'skip' | 'limit' | 'export_xlsx' | 'export_pdf'>): Promise<void> => {
    const response = await apiClient.get('/admin/reports/collection/detailed', {
      params: { ...params, export_csv: true },
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `detailed-collection-${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  // Export Detailed Collection as XLSX
  exportDetailedCollectionXLSX: async (params: Omit<DetailedCollectionParams, 'skip' | 'limit' | 'export_csv' | 'export_pdf'>): Promise<void> => {
    const response = await apiClient.get('/admin/reports/collection/detailed', {
      params: { ...params, export_xlsx: true },
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `detailed-collection-${Date.now()}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  // Export Detailed Collection as PDF
  exportDetailedCollectionPDF: async (params: Omit<DetailedCollectionParams, 'skip' | 'limit' | 'export_csv' | 'export_xlsx'>): Promise<void> => {
    const response = await apiClient.get('/admin/reports/collection/detailed', {
      params: { ...params, export_pdf: true },
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'application/pdf' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `detailed-collection-${Date.now()}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  // Deposits Report APIs
  getDepositsReport: async (params?: DepositsReportParams): Promise<DepositsReport> => {
    const response: AxiosResponse<DepositsReport> = await apiClient.get('/admin/deposits/report', {
      params: params || {},
    });
    return response.data;
  },

  // Export Deposits Report as CSV
  exportDepositsReportCSV: async (params?: Omit<DepositsReportParams, 'skip' | 'limit' | 'export_xlsx' | 'export_pdf'>): Promise<void> => {
    const response = await apiClient.get('/admin/deposits/report', {
      params: { ...params, export_csv: true },
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `deposits-report-${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  // Export Deposits Report as XLSX
  exportDepositsReportXLSX: async (params?: Omit<DepositsReportParams, 'skip' | 'limit' | 'export_csv' | 'export_pdf'>): Promise<void> => {
    const response = await apiClient.get('/admin/deposits/report', {
      params: { ...params, export_xlsx: true },
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `deposits-report-${Date.now()}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  // Export Deposits Report as PDF
  exportDepositsReportPDF: async (params?: Omit<DepositsReportParams, 'skip' | 'limit' | 'export_csv' | 'export_xlsx'>): Promise<void> => {
    const response = await apiClient.get('/admin/deposits/report', {
      params: { ...params, export_pdf: true },
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'application/pdf' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `deposits-report-${Date.now()}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  // Payment Reports
  getPaymentPerProduct: async (params?: PaymentPerProductParams): Promise<PaymentPerProductReport> => {
    const response: AxiosResponse<PaymentPerProductReport> = await apiClient.get('/admin/reports/payment/per-product', {
      params,
    });
    return response.data;
  },

  getPaymentPerPeriod: async (params?: PaymentPerPeriodParams): Promise<PaymentPerPeriodReport> => {
    const response: AxiosResponse<PaymentPerPeriodReport> = await apiClient.get('/admin/reports/payment/per-period', {
      params,
    });
    return response.data;
  },

  getDrawResult: async (params: DrawResultParams): Promise<DrawResult> => {
    const response: AxiosResponse<DrawResult> = await apiClient.get('/admin/reports/draw-result', {
      params,
    });
    return response.data;
  },

  // Shika Transaction Fees
  getShikaTransactionFees: async (params?: ShikaTransactionFeesParams): Promise<ShikaTransactionFeesReport> => {
    const response: AxiosResponse<ShikaTransactionFeesReport> = await apiClient.get('/super-admin/shika-transaction-fees', {
      params: params || {},
    });
    return response.data;
  },

  getShikaTransactionFeesSummary: async (params?: ShikaTransactionFeesSummaryParams): Promise<ShikaTransactionFeesSummary> => {
    const response: AxiosResponse<ShikaTransactionFeesSummary> = await apiClient.get('/super-admin/shika-transaction-fees/summary', {
      params: params || {},
    });
    return response.data;
  },

  // Reloaded Wins
  getReloadedWinsSummary: async (params?: ReloadedWinsParams): Promise<ReloadedWinsSummary> => {
    const response: AxiosResponse<ReloadedWinsSummary> = await apiClient.get('/admin/reports/reloaded-wins/summary', {
      params,
    });
    return response.data;
  },

  getReloadedWinsDetail: async (params?: ReloadedWinsDetailParams): Promise<ReloadedWinsDetailResponse> => {
    const response: AxiosResponse<ReloadedWinsDetailResponse> = await apiClient.get('/admin/reports/reloaded-wins/detail', {
      params,
    });
    return response.data;
  },
};

// Dashboard API Functions
export const dashboardAPI = {
  // Get dashboard stats
  getActiveGamesCount: async (): Promise<{ value: string }> => {
    const response: AxiosResponse<{ value: string }> = await apiClient.get('/admin/dashboard/stats/active-games');
    return response.data;
  },

  getTotalUsersCount: async (params?: { role?: string }): Promise<{ value: string }> => {
    const response: AxiosResponse<{ value: string }> = await apiClient.get('/admin/dashboard/stats/total-users', { params });
    return response.data;
  },

  getPendingDrawsCount: async (): Promise<{ value: string }> => {
    const response: AxiosResponse<{ value: string }> = await apiClient.get('/admin/dashboard/stats/pending-draws');
    return response.data;
  },

  getRevenueThisMonth: async (): Promise<{ value: string }> => {
    const response: AxiosResponse<{ value: string }> = await apiClient.get('/admin/dashboard/stats/revenue-this-month');
    return response.data;
  },

  getTotalWinnings: async (params?: DashboardAnalyticsParams): Promise<{ value: string }> => {
    const response: AxiosResponse<{ value: string }> = await apiClient.get('/admin/dashboard/stats/total-winnings', {
      params,
    });
    return response.data;
  },

  getWinningTicketsCount: async (params?: DashboardAnalyticsParams): Promise<{ value: string }> => {
    const response: AxiosResponse<{ value: string }> = await apiClient.get('/admin/dashboard/stats/winning-tickets', {
      params,
    });
    return response.data;
  },

  // Get analytics data
  getUserRegistrationAnalytics: async (params?: DashboardAnalyticsParams): Promise<UserRegistrationAnalytics[]> => {
    // Default to last 30 days if no date range provided
    const defaultEndDate = new Date().toISOString().split('T')[0];
    const defaultStartDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    
    const response: AxiosResponse<UserRegistrationAnalytics[]> = await apiClient.get('/admin/dashboard/analytics/user-registrations', {
      params: params || { start_date: defaultStartDate, end_date: defaultEndDate },
    });
    return response.data;
  },

  getRevenueAnalytics: async (params?: DashboardAnalyticsParams): Promise<RevenueAnalytics[]> => {
    // Default to last 30 days if no date range provided
    const defaultEndDate = new Date().toISOString().split('T')[0];
    const defaultStartDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    
    const response: AxiosResponse<RevenueAnalytics[]> = await apiClient.get('/admin/dashboard/analytics/revenue', {
      params: params || { start_date: defaultStartDate, end_date: defaultEndDate },
    });
    return response.data;
  },

  getGamePerformanceAnalytics: async (params?: GamePerformanceParams): Promise<GamePerformanceAnalytics[]> => {
    const response: AxiosResponse<GamePerformanceAnalytics[]> = await apiClient.get('/admin/dashboard/analytics/game-performance', {
      params: params || { limit: 5 },
    });
    return response.data;
  },

  // Get recent activities
  getRecentActivities: async (params?: RecentActivitiesParams): Promise<RecentActivity[]> => {
    const response: AxiosResponse<RecentActivity[]> = await apiClient.get('/admin/dashboard/recent-activities', {
      params: params || { limit: 10 },
    });
    return response.data;
  },
};

// Broadcast Messages API Functions
export const broadcastAPI = {
  // Send a broadcast message (Super Admin only)
  sendBroadcast: async (payload: CreateBroadcastPayload): Promise<BroadcastMessage> => {
    const response: AxiosResponse<BroadcastMessage> = await apiClient.post('/super-admin/broadcasts', payload);
    return response.data;
  },

  // Get broadcast messages (Super Admin endpoint with filters)
  getBroadcasts: async (params?: GetBroadcastsParams): Promise<BroadcastsResponse> => {
    const response: AxiosResponse<BroadcastsResponse> = await apiClient.get('/super-admin/broadcasts', {
      params: params || {},
    });
    return response.data;
  },
};

// Generic API client export
export default apiClient;

// Helper function for handling API errors
// APK Management API Types
export interface APKVersion {
  id: number;
  version_code: number;
  version_name: string;
  release_notes: string;
  is_mandatory: boolean;
  file_path: string;
  is_active: boolean;
  uploaded_at: string;
}

export interface UploadAPKPayload {
  version_code: number;
  version_name: string;
  is_mandatory: boolean;
  release_notes?: string;
  file: File;
  file_size: number;
}

export interface ListAPKParams {
  skip?: number;
  limit?: number;
}

// APK Management API Functions
export const apkAPI = {
  // Upload a new APK version
  uploadAPK: async (payload: UploadAPKPayload): Promise<APKVersion> => {
    const formData = new FormData();
    formData.append('version_code', payload.version_code.toString());
    formData.append('version_name', payload.version_name);
    formData.append('is_mandatory', payload.is_mandatory.toString());
    if (payload.release_notes) {
      formData.append('release_notes', payload.release_notes);
    }
    formData.append('file', payload.file);
    formData.append('file_size', payload.file_size.toString());

    const response: AxiosResponse<APKVersion> = await apiClient.post(
      '/admin/pos-apks/upload',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data;
  },

  // List all APK versions
  listAPKs: async (params?: ListAPKParams): Promise<APKVersion[]> => {
    const response: AxiosResponse<APKVersion[]> = await apiClient.get('/admin/pos-apks/', {
      params: params || {},
    });
    return response.data;
  },

  // Set an APK version as active
  setActiveAPK: async (versionId: number): Promise<APKVersion> => {
    const response: AxiosResponse<APKVersion> = await apiClient.post(
      `/admin/pos-apks/${versionId}/set-active`
    );
    return response.data;
  },

  // Delete an APK version
  deleteAPK: async (versionId: number): Promise<void> => {
    await apiClient.delete(`/admin/pos-apks/${versionId}`);
  },
};

// System Settings API Types
export interface SystemSettings {
  general_kiosk_password: string;
  payout_limit_amount: number;
  winning_ticket_expiration_days: number;
  password_reset_token_lifetime_hours: number;
  retailer_activity_days_threshold: number;
  lmc_commission?: number; // General commission applied to LMCs (percentage)
  retailer_bonus?: number; // Bonus percentage applied to retailers
  // Bonus payout configuration
  bonus_payment_method?: 'wallet' | 'momo';
  // For MoMo payments, schedule can be 'instant' (triggered immediately when admin runs job),
  // 'daily', 'weekly', 'monthly', or 'custom' (custom number of days stored in momo_payout_interval_days)
  momo_payout_schedule?: 'instant' | 'daily' | 'weekly' | 'monthly' | 'custom';
  // If schedule is 'custom', this contains the number of days; otherwise may be null
  momo_payout_interval_days?: number | null;
  // On MoMo failure: 'notify' (leave failed for manual review), 'retry' (retry on next job), 'fallback_wallet' (credit wallet)
  momo_failure_handling?: 'notify' | 'retry' | 'fallback_wallet';
}

export interface UpdateSystemSettingsPayload {
  general_kiosk_password?: string;
  payout_limit_amount?: number;
  winning_ticket_expiration_days?: number;
  password_reset_token_lifetime_hours?: number;
  retailer_activity_days_threshold?: number;
  lmc_commission?: number;
  retailer_bonus?: number;
  bonus_payment_method?: 'wallet' | 'momo';
  momo_payout_schedule?: 'instant' | 'daily' | 'weekly' | 'monthly' | 'custom';
  momo_payout_interval_days?: number | null;
  momo_failure_handling?: 'notify' | 'retry' | 'fallback_wallet';
}

// Access Control API Types
export interface APIAction {
  name: string;
  path: string;
  method: string;
  summary: string;
  required_permission: string;
}

export interface Permission {
  id: number;
  name: string;
  description: string;
  route?: string;
}

export interface Privilege {
  id: number;
  key: string;
  display_name: string;
  description: string | null;
  frontend_route: string;
  permissions: Permission[];
}

export interface Role {
  id: number;
  name: string;
  description: string;
  permissions: string[] | Permission[];
  privileges?: Privilege[];
}

export interface CreateRolePayload {
  name: string;
  description: string;
  privilege_keys: string[];
}

export interface UpdateRolePrivilegesPayload {
  privilege_keys: string[];
}

export interface UpdateRolePermissionsPayload {
  permission_names: string[];
}

export interface UpdatePrivilegePermissionsPayload {
  permission_names: string[];
}

export interface CreatePermissionPayload {
  name: string;
  description: string;
  route: string;
}

// System Settings API Functions
export const systemSettingsAPI = {
  // Get current system settings
  getSystemSettings: async (): Promise<SystemSettings> => {
    const response: AxiosResponse<SystemSettings> = await apiClient.get('/super-admin/system-settings');
    return response.data;
  },

  // Update system settings
  updateSystemSettings: async (payload: UpdateSystemSettingsPayload): Promise<SystemSettings> => {
    const response: AxiosResponse<SystemSettings> = await apiClient.put('/super-admin/system-settings', payload);
    return response.data;
  },
};

// Access Control API Functions
export const accessControlAPI = {
  // ========== Privilege Management ==========
  // List all available privileges
  listPrivileges: async (): Promise<Privilege[]> => {
    const response: AxiosResponse<Privilege[]> = await apiClient.get('/super-admin/access-control/privileges');
    return response.data;
  },

  // Update permissions for a specific privilege (Super Admin only)
  updatePrivilegePermissions: async (privilegeId: number, payload: UpdatePrivilegePermissionsPayload): Promise<Privilege> => {
    const response: AxiosResponse<Privilege> = await apiClient.put(`/super-admin/access-control/privileges/${privilegeId}/permissions`, payload);
    return response.data;
  },

  // ========== Role Management ==========
  // List all roles
  listRoles: async (): Promise<Role[]> => {
    const response: AxiosResponse<Role[]> = await apiClient.get('/super-admin/access-control/roles');
    return response.data;
  },

  // Create a new role with privileges
  createRole: async (payload: CreateRolePayload): Promise<Role> => {
    const response: AxiosResponse<Role> = await apiClient.post('/super-admin/access-control/roles', payload);
    return response.data;
  },

  // Update privileges for a role
  updateRolePrivileges: async (roleIdentifier: number | string, payload: UpdateRolePrivilegesPayload): Promise<Role> => {
    const response: AxiosResponse<Role> = await apiClient.put(`/super-admin/access-control/roles/${roleIdentifier}/privileges`, payload);
    return response.data;
  },

  // Delete a role
  deleteRole: async (roleId: number): Promise<void> => {
    await apiClient.delete(`/super-admin/access-control/roles/${roleId}`);
  },

  // ========== Permission Management ==========
  // List all available permissions
  listPermissions: async (): Promise<Permission[]> => {
    const response: AxiosResponse<Permission[]> = await apiClient.get('/super-admin/access-control/permissions');
    return response.data;
  },

  // Get all securable API actions
  getActions: async (): Promise<APIAction[]> => {
    const response: AxiosResponse<APIAction[]> = await apiClient.get('/super-admin/access-control/actions');
    return response.data;
  },

  // Create a new custom permission
  createPermission: async (payload: CreatePermissionPayload): Promise<Permission> => {
    const response: AxiosResponse<Permission> = await apiClient.post('/super-admin/access-control/permissions', payload);
    return response.data;
  },

  // ========== Legacy Methods (for backward compatibility) ==========
  // Update permissions for a role (old method - deprecated)
  updateRolePermissions: async (roleId: number, payload: UpdateRolePermissionsPayload): Promise<Role> => {
    const response: AxiosResponse<Role> = await apiClient.put(`/super-admin/access-control/roles/${roleId}/permissions`, payload);
    return response.data;
  },
};

export const handleAPIError = (error: unknown): string => {
  const apiError = error as {
    response?: {
      data?: {
        detail?: unknown;
        message?: unknown;
      };
    };
    message?: string;
  };

  const detail = apiError.response?.data?.detail;
  if (detail) {
    return typeof detail === 'string' ? detail : JSON.stringify(detail);
  }
  const message = apiError.response?.data?.message;
  if (message) {
    return typeof message === 'string' ? message : JSON.stringify(message);
  }
  if (apiError.message) {
    return apiError.message;
  }
  return 'An unexpected error occurred';
};
