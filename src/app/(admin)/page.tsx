"use client";
import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { usePermissions } from "@/hooks/usePermissions";
import { getFirstAccessibleRoute } from "@/utils/privilegeRoutes";
import { dashboardAPI, userAPI, reportsAPI, handleAPIError, RecentActivity, UserRegistrationAnalytics, RevenueAnalytics, GamePerformanceAnalytics, User, WinReportItem } from "@/lib/api";
import Link from "next/link";
import DashboardChart from "@/components/charts/DashboardChart";
import RetailerMap from "@/components/maps/RetailerMap";
import { PermissionGuard } from "@/components/auth/PermissionGuard";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCediSign, faTrophy } from '@fortawesome/free-solid-svg-icons';
import DatePicker from "@/components/form/date-picker";

interface DashboardStats {
  activeGames: string;
  retailers: string;
  lmc: string;
  staff: string;
  pendingDraws: string;
  revenueThisMonth: string;
  totalWinnings: string;
  winningTickets: string;
}

export default function Dashboard() {
  const { user } = useAuth();
  const router = useRouter();
  const { hasPrivilege, loading: permissionsLoading } = usePermissions();
  const [stats, setStats] = useState<DashboardStats>({
    activeGames: '-',
    retailers: '-',
    lmc: '-',
    staff: '-',
    pendingDraws: '-',
    revenueThisMonth: '-',
    totalWinnings: '-',
    winningTickets: '-',
  });
  const [userRegistrations, setUserRegistrations] = useState<UserRegistrationAnalytics[]>([]);
  const [revenueData, setRevenueData] = useState<RevenueAnalytics[]>([]);
  const [gamePerformance, setGamePerformance] = useState<GamePerformanceAnalytics[]>([]);
  const [recentActivities, setRecentActivities] = useState<RecentActivity[]>([]);
  const [winningTicketsList, setWinningTicketsList] = useState<WinReportItem[]>([]);
  const [retailers, setRetailers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [startDate, setStartDate] = useState<string>(() => {
    const date = new Date();
    date.setDate(date.getDate() - 30);
    return date.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState<string>(() => {
    return new Date().toISOString().split('T')[0];
  });

  const setDateRange = (days: number) => {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - days);
    
    setEndDate(end.toISOString().split('T')[0]);
    setStartDate(start.toISOString().split('T')[0]);
  };

  const loadDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Prepare date parameters, only include them if they have values
      const dateParams: Record<string, string> = {};
      if (startDate) dateParams.start_date = startDate;
      if (endDate) dateParams.end_date = endDate;

      // Load all dashboard data in parallel
      const [
        activeGamesData,
        retailersCountData,
        lmcCountData,
        adminCountData,
        superAdminCountData,
        supportCountData,
        pendingDrawsData,
        revenueThisMonthData,
        totalWinningsData,
        winningTicketsData,
        userRegistrationsData,
        revenueAnalyticsData,
        gamePerformanceData,
        recentActivitiesData,
        retailersData,
      ] = await Promise.all([
        dashboardAPI.getActiveGamesCount(),
        dashboardAPI.getTotalUsersCount({ role: 'retailer' }),
        dashboardAPI.getTotalUsersCount({ role: 'lmc' }),
        dashboardAPI.getTotalUsersCount({ role: 'admin' }),
        dashboardAPI.getTotalUsersCount({ role: 'super_admin' }),
        dashboardAPI.getTotalUsersCount({ role: 'support' }),
        dashboardAPI.getPendingDrawsCount(),
        dashboardAPI.getRevenueThisMonth(),
        dashboardAPI.getTotalWinnings(dateParams),
        dashboardAPI.getWinningTicketsCount(dateParams),
        dashboardAPI.getUserRegistrationAnalytics(dateParams),
        dashboardAPI.getRevenueAnalytics(dateParams),
        dashboardAPI.getGamePerformanceAnalytics({ limit: 5 }),
        dashboardAPI.getRecentActivities({ limit: 10 }),
        userAPI.getAllRetailers({ limit: 100 }),
      ]);

      // Fetch recent winning tickets (wins per period, same date range); don't block dashboard on failure
      let winningTickets: WinReportItem[] = [];
      try {
        const winsReport = await reportsAPI.getWinsPerPeriod({
          start_date: startDate,
          end_date: endDate,
          limit: 10,
          skip: 0,
        });
        winningTickets = winsReport.items ?? [];
      } catch {
        // Non-critical: dashboard still works without this list
      }

      // Calculate total staff (admin + super_admin + support)
      const staffCount = parseInt(adminCountData.value || '0') +
                        parseInt(superAdminCountData.value || '0') +
                        parseInt(supportCountData.value || '0');

      setStats({
        activeGames: activeGamesData.value,
        retailers: retailersCountData.value,
        lmc: lmcCountData.value,
        staff: staffCount.toString(),
        pendingDraws: pendingDrawsData.value,
        revenueThisMonth: revenueThisMonthData.value,
        totalWinnings: totalWinningsData.value,
        winningTickets: winningTicketsData.value,
      });

      setUserRegistrations(userRegistrationsData);
      setRevenueData(revenueAnalyticsData);
      setGamePerformance(gamePerformanceData);
      setRecentActivities(recentActivitiesData);
      setWinningTicketsList(winningTickets);
      setRetailers(retailersData);
    } catch (err) {
      console.error('Error loading dashboard data:', err);
      setError(handleAPIError(err));
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate]);

  useEffect(() => {
    loadDashboardData();
  }, [startDate, endDate, loadDashboardData]);

  // Check if user has dashboard privilege, redirect to first available page if not
  useEffect(() => {
    // Only check permissions after they've loaded and we have a user
    if (permissionsLoading || !user) return;

    // Silent redirect if user doesn't have dashboard privilege
    if (!hasPrivilege('dashboard_page')) {
      const redirectPath = getFirstAccessibleRoute(user.privileges);
      router.push(redirectPath);
    }
  }, [permissionsLoading, user, hasPrivilege, router]);

  const formatCurrency = (value: string) => {
    const numValue = parseFloat(value);
    if (isNaN(numValue)) return value;
    return new Intl.NumberFormat('en-GH', {
      style: 'currency',
      currency: 'GHS',
      minimumFractionDigits: 0,
    }).format(numValue);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getActionIcon = (action: string) => {
    if (action.includes('create') || action.includes('add')) {
      return (
        <div className="w-8 h-8 bg-green-100 dark:bg-green-900 rounded-lg flex items-center justify-center">
          <svg className="w-4 h-4 text-green-600 dark:text-green-300" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
          </svg>
        </div>
      );
    }
    if (action.includes('update') || action.includes('edit')) {
      return (
        <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center">
          <svg className="w-4 h-4 text-blue-600 dark:text-blue-300" fill="currentColor" viewBox="0 0 20 20">
            <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
          </svg>
        </div>
      );
    }
    if (action.includes('delete') || action.includes('remove')) {
      return (
        <div className="w-8 h-8 bg-red-100 dark:bg-red-900 rounded-lg flex items-center justify-center">
          <svg className="w-4 h-4 text-red-600 dark:text-red-300" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9zM4 5a2 2 0 012-2v1a1 1 0 001 1h6a1 1 0 001-1V3a2 2 0 012 2v6.5l1.5 1.5A1 1 0 0117 12H3a1 1 0 01-.5-1.5L4 9V5z" clipRule="evenodd" />
          </svg>
        </div>
      );
    }
    return (
      <div className="w-8 h-8 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center">
        <svg className="w-4 h-4 text-gray-600 dark:text-gray-300" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
        </svg>
      </div>
    );
  };

  if (error) {
    return (
      <div className="space-y-6">
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800 dark:text-red-200">Error Loading Dashboard</h3>
              <p className="mt-1 text-sm text-red-700 dark:text-red-300">{error}</p>
              <button
                onClick={loadDashboardData}
                className="mt-2 text-sm text-red-600 dark:text-red-400 hover:text-red-500 font-medium"
              >
                Try Again
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <PermissionGuard requiredRoute="/">
      <div className="space-y-8">
      {/* Quick Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-5 lg:gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-4 lg:p-6 hover:shadow-md transition-shadow duration-200">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Active Games</p>
              <div className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">
                {loading ? (
                  <div className="animate-pulse bg-gray-200 dark:bg-gray-700 h-8 w-full max-w-[4rem] rounded"></div>
                ) : (
                  <span className="block break-words" title={stats.activeGames}>
                    {stats.activeGames}
                  </span>
                )}
              </div>
            </div>
            <div className="w-10 h-10 lg:w-12 lg:h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
              <svg className="w-5 h-5 lg:w-6 lg:h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M4 4a2 2 0 00-2 2v8a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2H4zm0 2h12v8H4V6z" clipRule="evenodd" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-4 lg:p-6 hover:shadow-md transition-shadow duration-200">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Retailers</p>
              <div className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">
                {loading ? (
                  <div className="animate-pulse bg-gray-200 dark:bg-gray-700 h-8 w-full max-w-[5rem] rounded"></div>
                ) : (
                  <span className="block break-words" title={stats.retailers}>
                    {stats.retailers}
                  </span>
                )}
              </div>
            </div>
            <div className="w-10 h-10 lg:w-12 lg:h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
              <svg className="w-5 h-5 lg:w-6 lg:h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-4 lg:p-6 hover:shadow-md transition-shadow duration-200">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">LMC</p>
              <div className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">
                {loading ? (
                  <div className="animate-pulse bg-gray-200 dark:bg-gray-700 h-8 w-full max-w-[5rem] rounded"></div>
                ) : (
                  <span className="block break-words" title={stats.lmc}>
                    {stats.lmc}
                  </span>
                )}
              </div>
            </div>
            <div className="w-10 h-10 lg:w-12 lg:h-12 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
              <svg className="w-5 h-5 lg:w-6 lg:h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M4 4a2 2 0 012-2h8a2 2 0 012 2v12a1 1 0 110 2h-3a1 1 0 01-1-1v-2a1 1 0 00-1-1H9a1 1 0 00-1 1v2a1 1 0 01-1 1H4a1 1 0 110-2V4zm3 1h2v2H7V5zm2 4H7v2h2V9zm2-4h2v2h-2V5zm2 4h-2v2h2V9z" clipRule="evenodd" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-4 lg:p-6 hover:shadow-md transition-shadow duration-200">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Staff</p>
              <div className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">
                {loading ? (
                  <div className="animate-pulse bg-gray-200 dark:bg-gray-700 h-8 w-full max-w-[5rem] rounded"></div>
                ) : (
                  <span className="block break-words" title={stats.staff}>
                    {stats.staff}
                  </span>
                )}
              </div>
            </div>
            <div className="w-10 h-10 lg:w-12 lg:h-12 bg-gradient-to-br from-teal-500 to-teal-600 rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
              <svg className="w-5 h-5 lg:w-6 lg:h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-4 lg:p-6 hover:shadow-md transition-shadow duration-200">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Pending Draws</p>
              <div className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">
                {loading ? (
                  <div className="animate-pulse bg-gray-200 dark:bg-gray-700 h-8 w-full max-w-[4rem] rounded"></div>
                ) : (
                  <span className="block break-words" title={stats.pendingDraws}>
                    {stats.pendingDraws}
                  </span>
                )}
              </div>
            </div>
            <div className="w-10 h-10 lg:w-12 lg:h-12 bg-gradient-to-br from-amber-500 to-orange-500 rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
              <svg className="w-5 h-5 lg:w-6 lg:h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-4 lg:p-6 hover:shadow-md transition-shadow duration-200">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Revenue This Month</p>
              <div className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900 dark:text-white">
                {loading ? (
                  <div className="animate-pulse bg-gray-200 dark:bg-gray-700 h-8 w-full max-w-[6rem] rounded"></div>
                ) : (
                  <span className="block break-words leading-tight" title={formatCurrency(stats.revenueThisMonth)}>
                    {formatCurrency(stats.revenueThisMonth)}
                  </span>
                )}
              </div>
            </div>
            <div className="w-10 h-10 lg:w-12 lg:h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
              <FontAwesomeIcon icon={faCediSign} className="w-5 h-5 lg:w-6 lg:h-6 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-4 lg:p-6 hover:shadow-md transition-shadow duration-200">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Total Winnings</p>
              <div className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900 dark:text-white">
                {loading ? (
                  <div className="animate-pulse bg-gray-200 dark:bg-gray-700 h-8 w-full max-w-[6rem] rounded"></div>
                ) : (
                  <span className="block break-words leading-tight" title={formatCurrency(stats.totalWinnings)}>
                    {formatCurrency(stats.totalWinnings)}
                  </span>
                )}
              </div>
            </div>
            <div className="w-10 h-10 lg:w-12 lg:h-12 bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
              <FontAwesomeIcon icon={faTrophy} className="w-5 h-5 lg:w-6 lg:h-6 text-white" />
            </div>
          </div>
        </div>

        {/* Winning Tickets count card - shows value from /admin/dashboard/stats/winning-tickets */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-4 lg:p-6 hover:shadow-md transition-shadow duration-200">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Winning Tickets</p>
              <div className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">
                {loading ? (
                  <div className="animate-pulse bg-gray-200 dark:bg-gray-700 h-8 w-full max-w-[4rem] rounded"></div>
                ) : (
                  <span className="block break-words" title={stats.winningTickets}>
                    {stats.winningTickets}
                  </span>
                )}
              </div>
            </div>
            <div className="w-10 h-10 lg:w-12 lg:h-12 bg-gradient-to-br from-amber-500 to-amber-600 rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
              <FontAwesomeIcon icon={faTrophy} className="w-5 h-5 lg:w-6 lg:h-6 text-white" />
            </div>
          </div>
        </div>
      </div>

      {/* Analytics Section */}
      <div className="space-y-6">
        {/* Analytics Header with Filters */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">Analytics Overview</h2>

            <div className="flex flex-col sm:flex-row gap-3">
              {/* Date Range Inputs */}
              <div className="flex items-center gap-3">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  <label htmlFor="start-date" className="text-sm font-medium text-gray-700 dark:text-gray-300 whitespace-nowrap">
                    From
                  </label>
                  <div className="w-full sm:w-auto">
                    <DatePicker
                      id="start-date"
                      mode="single"
                      defaultDate={startDate}
                      placeholder="Select start date"
                      onChange={(selectedDates) => {
                        if (selectedDates.length > 0) {
                          const date = selectedDates[0];
                          const formattedDate = new Date(date).toISOString().split('T')[0];
                          setStartDate(formattedDate);
                        }
                      }}
                    />
                  </div>
                </div>
                <span className="hidden sm:block text-gray-400">—</span>
                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  <label htmlFor="end-date" className="text-sm font-medium text-gray-700 dark:text-gray-300 whitespace-nowrap">
                    To
                  </label>
                  <div className="w-full sm:w-auto">
                    <DatePicker
                      id="end-date"
                      mode="single"
                      defaultDate={endDate}
                      placeholder="Select end date"
                      onChange={(selectedDates) => {
                        if (selectedDates.length > 0) {
                          const date = selectedDates[0];
                          const formattedDate = new Date(date).toISOString().split('T')[0];
                          setEndDate(formattedDate);
                        }
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Apply Button */}
              <button
                onClick={loadDashboardData}
                disabled={loading}
                className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all whitespace-nowrap"
              >
                {loading ? 'Loading...' : 'Apply'}
              </button>
            </div>
          </div>

          {/* Quick Date Range Presets */}
          <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium text-gray-500 dark:text-gray-400">Quick select:</span>
              <button
                onClick={() => setDateRange(7)}
                className="px-3 py-1.5 text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors duration-200"
              >
                Last 7 days
              </button>
              <button
                onClick={() => setDateRange(30)}
                className="px-3 py-1.5 text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors duration-200"
              >
                Last 30 days
              </button>
              <button
                onClick={() => setDateRange(90)}
                className="px-3 py-1.5 text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors duration-200"
              >
                Last 90 days
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <DashboardChart
            data={userRegistrations}
            title="User Registrations"
            color="#10B981"
            height={320}
            gradient={true}
          />
          <DashboardChart
            data={revenueData}
            title="Revenue Trend"
            color="#3B82F6"
            height={320}
            gradient={true}
          />
        </div>

        {/* Retailer Locations Map */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">Retailer Locations</h2>
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                <span className="text-sm text-gray-500 dark:text-gray-400">
                  {retailers.filter(r => r.retailer_profile?.latitude && r.retailer_profile?.longitude).length} Active Locations
                </span>
              </div>
            </div>
          </div>
          <div className="p-6">
            <RetailerMap 
              retailers={retailers} 
              loading={loading} 
              height={400} 
            />
          </div>
        </div>
      </div>

      {/* Game Performance Section */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">Top Performing Games</h2>
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
              <span className="text-sm text-gray-500 dark:text-gray-400">By Revenue</span>
            </div>
          </div>
        </div>
        <div className="p-6">
          {loading ? (
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="animate-pulse flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="bg-gray-200 dark:bg-gray-700 h-10 w-10 rounded-lg"></div>
                    <div className="bg-gray-200 dark:bg-gray-700 h-4 w-32 rounded"></div>
                  </div>
                  <div className="bg-gray-200 dark:bg-gray-700 h-4 w-20 rounded"></div>
                </div>
              ))}
            </div>
          ) : gamePerformance.length > 0 ? (
            <div className="space-y-3">
              {gamePerformance.map((game, index) => (
                <div key={index} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl border border-gray-100 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors duration-200">
                  <div className="flex items-center space-x-4">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-white font-semibold shadow-md ${
                      index === 0 ? 'bg-gradient-to-br from-yellow-400 to-yellow-500' :
                      index === 1 ? 'bg-gradient-to-br from-gray-400 to-gray-500' :
                      index === 2 ? 'bg-gradient-to-br from-amber-600 to-amber-700' :
                      'bg-gradient-to-br from-blue-500 to-blue-600'
                    }`}>
                      {index < 3 ? (
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M5 2a1 1 0 011 1v1h1a1 1 0 010 2H6v1a1 1 0 01-2 0V6H3a1 1 0 010-2h1V3a1 1 0 011-1zm0 10a1 1 0 011 1v1h1a1 1 0 110 2H6v1a1 1 0 11-2 0v-1H3a1 1 0 110-2h1v-1a1 1 0 011-1zM12 2a1 1 0 01.967.744L14.146 7.2 17.5 9.134a1 1 0 010 1.732L14.146 12.8l-1.179 4.456a1 1 0 01-1.934 0L9.854 12.8 6.5 10.866a1 1 0 010-1.732L9.854 7.2l1.179-4.456A1 1 0 0112 2z" clipRule="evenodd" />
                        </svg>
                      ) : (
                        <span className="text-sm">#{index + 1}</span>
                      )}
                    </div>
                    <div>
                      <h3 className="font-medium text-gray-900 dark:text-white">{game.game_name}</h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400">Game #{index + 1}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-gray-900 dark:text-white">
                      {formatCurrency(game.total_revenue.toString())}
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Total Revenue</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <svg className="w-12 h-12 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              <p className="text-gray-500 dark:text-gray-400">No game performance data available</p>
            </div>
          )}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">Recent Activities</h2>
            {/* <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-sm text-gray-500 dark:text-gray-400">Live</span>
            </div> */}
          </div>
        </div>
        <div className="p-6">
          {loading ? (
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="animate-pulse flex items-start space-x-4">
                  <div className="bg-gray-200 dark:bg-gray-700 h-8 w-8 rounded-lg"></div>
                  <div className="flex-1">
                    <div className="bg-gray-200 dark:bg-gray-700 h-4 w-3/4 rounded mb-2"></div>
                    <div className="bg-gray-200 dark:bg-gray-700 h-3 w-1/2 rounded"></div>
                  </div>
                  <div className="bg-gray-200 dark:bg-gray-700 h-3 w-20 rounded"></div>
                </div>
              ))}
            </div>
          ) : recentActivities.length > 0 ? (
            <div className="space-y-3">
              {recentActivities.map((activity, index) => (
                <div key={index} className="flex items-start space-x-4 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl border border-gray-100 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors duration-200">
                  {getActionIcon(activity.action)}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-white">
                      {activity.action}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 line-clamp-2">
                      {activity.details}
                    </p>
                    <div className="flex items-center justify-between mt-2">
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        by {activity.admin_email}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 bg-gray-200 dark:bg-gray-600 px-2 py-1 rounded-full">
                        {formatDate(activity.timestamp)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <svg className="w-12 h-12 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-gray-500 dark:text-gray-400">No recent activities</p>
            </div>
          )}
        </div>
      </div>

      {/* Winning Tickets Card */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">Winning Tickets</h2>
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-amber-500 rounded-full"></div>
              <span className="text-sm text-gray-500 dark:text-gray-400">
                {startDate} – {endDate}
              </span>
              <Link
                href="/reports/win-report"
                className="text-sm font-medium text-[#1e3a70] dark:text-blue-400 hover:underline"
              >
                View all
              </Link>
            </div>
          </div>
        </div>
        <div className="p-6">
          {loading ? (
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="animate-pulse flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="bg-gray-200 dark:bg-gray-700 h-10 w-24 rounded-lg"></div>
                    <div className="bg-gray-200 dark:bg-gray-700 h-4 w-32 rounded"></div>
                  </div>
                  <div className="bg-gray-200 dark:bg-gray-700 h-4 w-20 rounded"></div>
                </div>
              ))}
            </div>
          ) : winningTicketsList.length > 0 ? (
            <div className="space-y-3">
              {winningTicketsList.map((ticket, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl border border-gray-100 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors duration-200"
                >
                  <div className="flex-1 min-w-0 space-y-1">
                    <p className="font-mono text-sm font-medium text-gray-900 dark:text-white truncate" title={ticket.ticket_number_masked}>
                      {ticket.ticket_number_masked}
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
                      {ticket.product_name} · {ticket.draw_name}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {ticket.sales_date_time}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0 ml-4">
                    <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                      ticket.win_status === 'claimed' ? 'bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-300' :
                      ticket.win_status === 'pending' ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300' :
                      'bg-gray-100 dark:bg-gray-600 text-gray-700 dark:text-gray-300'
                    }`}>
                      {ticket.win_status}
                    </span>
                    <p className="text-lg font-bold text-gray-900 dark:text-white whitespace-nowrap">
                      {formatCurrency(ticket.total_amount_won)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <FontAwesomeIcon icon={faTrophy} className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 dark:text-gray-400">No winning tickets in this period</p>
              <Link
                href="/reports/win-report"
                className="mt-2 inline-block text-sm font-medium text-[#1e3a70] dark:text-blue-400 hover:underline"
              >
                Open Win Report
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
    </PermissionGuard>
  );
}
