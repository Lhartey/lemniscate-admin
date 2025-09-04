"use client";
import React, { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { drawAPI, handleAPIError, Draw } from "../../../../../lib/api";
import { CheckCircleIcon, PencilIcon } from "../../../../../icons";
import Link from "next/link";

const DrawDetails: React.FC = () => {
  const router = useRouter();
  const params = useParams();
  const drawId = parseInt(params.id as string);
  
  const [draw, setDraw] = useState<Draw | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDrawDetails = async () => {
      try {
        setLoading(true);
        const drawData = await drawAPI.getDrawDetails(drawId);
        setDraw(drawData);
      } catch (err) {
        setError(handleAPIError(err));
      } finally {
        setLoading(false);
      }
    };

    if (drawId) {
      fetchDrawDetails();
    }
  }, [drawId]);

  const getStatusInfo = (draw: Draw) => {
    if (draw.is_completed) {
      return {
        status: 'completed',
        label: 'Completed',
        description: 'Numbers confirmed and payouts processed',
        color: 'bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100',
        iconColor: 'text-green-500'
      };
    } else if (draw.winning_numbers_entry1 && !draw.winning_numbers_entry2) {
      return {
        status: 'partial',
        label: 'Awaiting Second Entry',
        description: 'First admin has entered numbers, waiting for confirmation',
        color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-800 dark:text-yellow-100',
        iconColor: 'text-yellow-500'
      };
    } else if (draw.winning_numbers_entry1) {
      return {
        status: 'first_entry',
        label: 'First Entry Done',
        description: 'Numbers entered by first admin',
        color: 'bg-orange-100 text-orange-800 dark:bg-orange-800 dark:text-orange-100',
        iconColor: 'text-orange-500'
      };
    } else {
      return {
        status: 'pending',
        label: 'Pending Numbers',
        description: 'Waiting for winning numbers to be entered',
        color: 'bg-red-100 text-red-800 dark:bg-red-800 dark:text-red-100',
        iconColor: 'text-red-500'
      };
    }
  };

  const getTimeStatus = (drawTime: string) => {
    const now = new Date();
    const drawDate = new Date(drawTime);
    
    if (drawDate > now) {
      return { status: 'upcoming', label: 'Upcoming', color: 'text-blue-600 dark:text-blue-400' };
    } else {
      return { status: 'past', label: 'Draw Time Passed', color: 'text-red-600 dark:text-red-400' };
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            <span className="ml-3 text-gray-600 dark:text-gray-400">Loading draw details...</span>
          </div>
        </div>
      </div>
    );
  }

  if (error || !draw) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <button
            onClick={() => router.back()}
            className="mb-4 inline-flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back
          </button>
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg border border-gray-200 dark:border-gray-700 p-6">
            <div className="text-center">
              <div className="text-red-600 dark:text-red-400 mb-4">
                <svg className="w-12 h-12 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
              </div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                {error ? "Error Loading Draw" : "Draw Not Found"}
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                {error || "The requested draw could not be found."}
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const statusInfo = getStatusInfo(draw);
  const timeStatus = getTimeStatus(draw.draw_time);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => router.back()}
            className="mb-4 inline-flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Draws
          </button>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Draw Details</h1>
              <p className="mt-2 text-lg text-gray-600 dark:text-gray-400">
                {draw.draw_identifier}
              </p>
            </div>
            {!draw.is_completed && (
              <Link
                href={`/draws/winning-numbers?drawId=${draw.id}`}
                className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-md text-sm font-medium"
              >
                <PencilIcon className="h-4 w-4" />
                Enter Winning Numbers
              </Link>
            )}
          </div>
        </div>

        {/* Status Card */}
        <div className="mb-8 bg-white dark:bg-gray-800 shadow rounded-lg border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center">
            <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${statusInfo.color}`}>
              <div className={`w-2 h-2 rounded-full mr-2 ${statusInfo.iconColor.replace('text-', 'bg-')}`}></div>
              {statusInfo.label}
            </div>
            <span className="ml-4 text-gray-600 dark:text-gray-400">{statusInfo.description}</span>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Draw Information */}
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">Draw Information</h3>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Draw ID</dt>
                <dd className="mt-1 text-sm text-gray-900 dark:text-white">{draw.id}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Draw Identifier</dt>
                <dd className="mt-1 text-sm text-gray-900 dark:text-white">{draw.draw_identifier}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Scheduled Draw Time</dt>
                <dd className="mt-1 text-sm text-gray-900 dark:text-white">
                  <div>{new Date(draw.draw_time).toLocaleString()}</div>
                  <div className={`text-xs font-medium mt-1 ${timeStatus.color}`}>
                    {timeStatus.label}
                  </div>
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Created By Admin</dt>
                <dd className="mt-1 text-sm text-gray-900 dark:text-white">
                  {draw.created_by?.email || `Admin ID: ${draw.created_by_admin_id}`}
                </dd>
              </div>
              {draw.winning_numbers_confirmed_at && (
                <div>
                  <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Numbers Confirmed At</dt>
                  <dd className="mt-1 text-sm text-gray-900 dark:text-white">
                    {new Date(draw.winning_numbers_confirmed_at).toLocaleString()}
                  </dd>
                </div>
              )}
            </div>
          </div>

          {/* Game Information */}
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">Game Information</h3>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Game Name</dt>
                <dd className="mt-1 text-sm text-gray-900 dark:text-white">{draw.game.name}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Description</dt>
                <dd className="mt-1 text-sm text-gray-900 dark:text-white">{draw.game.template?.description || 'No description available'}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Ticket Price</dt>
                <dd className="mt-1 text-sm text-gray-900 dark:text-white">₵{draw.game.template?.ticket_price || 0}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Numbers Configuration</dt>
                <dd className="mt-1 text-sm text-gray-900 dark:text-white">
                  {draw.game.template?.winning_numbers_count || 0} numbers from 1 to {draw.game.template?.number_range || 0}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Game Status</dt>
                <dd className="mt-1">
                  <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                    draw.game.is_active 
                      ? 'bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100'
                      : 'bg-red-100 text-red-800 dark:bg-red-800 dark:text-red-100'
                  }`}>
                    {draw.game.is_active ? 'Active' : 'Inactive'}
                  </span>
                </dd>
              </div>
            </div>
          </div>

          {/* Winning Numbers */}
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">Winning Numbers</h3>
            </div>
            <div className="p-6">
              {draw.is_completed && draw.winning_numbers ? (
                <div className="space-y-4">
                  <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4 border border-green-200 dark:border-green-800">
                    <div className="flex items-center mb-2">
                      <CheckCircleIcon className="h-5 w-5 text-green-600 dark:text-green-400 mr-2" />
                      <span className="text-sm font-medium text-green-800 dark:text-green-200">Confirmed Numbers</span>
                    </div>
                    <div className="text-2xl font-bold text-green-900 dark:text-green-100">
                      {draw.winning_numbers}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                  </svg>
                  <h4 className="mt-4 text-sm font-medium text-gray-900 dark:text-white">No Winning Numbers Yet</h4>
                  <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                    Winning numbers will appear here once they are entered and confirmed.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Admin Entries */}
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">Admin Entries</h3>
            </div>
            <div className="p-6 space-y-4">
              {/* First Admin Entry */}
              <div className="border border-gray-200 dark:border-gray-600 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-sm font-medium text-gray-900 dark:text-white">First Admin Entry</h4>
                  {draw.admin_entry1_id ? (
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100">
                      <CheckCircleIcon className="h-3 w-3 mr-1" />
                      Complete
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300">
                      Pending
                    </span>
                  )}
                </div>
                {draw.admin_entry1_id ? (
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    <div>Admin: {draw.admin_entry1?.email || `ID: ${draw.admin_entry1_id}`}</div>
                    {draw.winning_numbers_entry1 && (
                      <div className="mt-1 font-mono text-xs bg-gray-100 dark:bg-gray-700 p-2 rounded">
                        Numbers: {draw.winning_numbers_entry1}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-sm text-gray-500 dark:text-gray-400">
                    Waiting for first admin to enter winning numbers
                  </div>
                )}
              </div>

              {/* Second Admin Entry */}
              <div className="border border-gray-200 dark:border-gray-600 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-sm font-medium text-gray-900 dark:text-white">Second Admin Entry</h4>
                  {draw.admin_entry2_id ? (
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100">
                      <CheckCircleIcon className="h-3 w-3 mr-1" />
                      Complete
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300">
                      Pending
                    </span>
                  )}
                </div>
                {draw.admin_entry2_id ? (
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    <div>Admin: {draw.admin_entry2?.email || `ID: ${draw.admin_entry2_id}`}</div>
                    {draw.winning_numbers_entry2 && (
                      <div className="mt-1 font-mono text-xs bg-gray-100 dark:bg-gray-700 p-2 rounded">
                        Numbers: {draw.winning_numbers_entry2}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-sm text-gray-500 dark:text-gray-400">
                    {draw.admin_entry1_id 
                      ? "Waiting for second admin to confirm numbers" 
                      : "Will be available after first entry is complete"
                    }
                  </div>
                )}
              </div>

              {/* Matching Status */}
              {draw.admin_entry1_id && draw.admin_entry2_id && (
                <div className={`border rounded-lg p-4 ${
                  draw.is_completed 
                    ? 'border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-900/20'
                    : 'border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20'
                }`}>
                  <div className="flex items-center">
                    {draw.is_completed ? (
                      <CheckCircleIcon className="h-5 w-5 text-green-600 dark:text-green-400 mr-2" />
                    ) : (
                      <svg className="h-5 w-5 text-red-600 dark:text-red-400 mr-2" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                      </svg>
                    )}
                    <span className={`text-sm font-medium ${
                      draw.is_completed 
                        ? 'text-green-800 dark:text-green-200'
                        : 'text-red-800 dark:text-red-200'
                    }`}>
                      {draw.is_completed ? 'Numbers matched and confirmed' : 'Numbers did not match - entries cleared'}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DrawDetails;
