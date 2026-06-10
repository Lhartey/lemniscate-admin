"use client";

import React, { useState, useEffect } from "react";
import { systemSettingsAPI, handleAPIError, SystemSettings, UpdateSystemSettingsPayload, bonusAPI, BonusTier } from "@/lib/api";
import Form from "@/components/form/Form";
import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import { CheckCircleIcon, InfoIcon } from "@/icons";

const SystemSettingsPage: React.FC = () => {
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [formData, setFormData] = useState<UpdateSystemSettingsPayload>({
    general_kiosk_password: "",
    payout_limit_amount: 0,
    winning_ticket_expiration_days: 0,
    password_reset_token_lifetime_hours: 0,
    retailer_activity_days_threshold: 0,
    lmc_commission: 0,
    retailer_bonus: 0,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [error, setError] = useState<string>("");
  const [success, setSuccess] = useState<string>("");
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  // Fetch current system settings on component mount
  useEffect(() => {
    fetchSystemSettings();
  }, []);

  const fetchSystemSettings = async () => {
    try {
      setIsLoadingData(true);
      const currentSettings = await systemSettingsAPI.getSystemSettings();
      setSettings(currentSettings);
      setFormData({
        general_kiosk_password: currentSettings.general_kiosk_password,
        payout_limit_amount: currentSettings.payout_limit_amount,
        winning_ticket_expiration_days: currentSettings.winning_ticket_expiration_days,
        password_reset_token_lifetime_hours: currentSettings.password_reset_token_lifetime_hours,
        retailer_activity_days_threshold: currentSettings.retailer_activity_days_threshold,
        lmc_commission: currentSettings.lmc_commission ?? 0,
        retailer_bonus: currentSettings.retailer_bonus ?? 0,
      });
    } catch (err) {
      setError(handleAPIError(err));
    } finally {
      setIsLoadingData(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;

    // Clear validation error for this field
    if (validationErrors[name]) {
      setValidationErrors(prev => ({
        ...prev,
        [name]: ""
      }));
    }

    // Handle numeric fields (everything except the kiosk password)
    if (name !== 'general_kiosk_password') {
      const numericValue = value === "" ? 0 : parseFloat(value);
      setFormData(prev => ({
        ...prev,
        [name]: isNaN(numericValue as number) ? 0 : (numericValue as number)
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.general_kiosk_password?.trim()) {
      errors.general_kiosk_password = "General kiosk password is required";
    } else if (formData.general_kiosk_password.length < 6) {
      errors.general_kiosk_password = "Password must be at least 6 characters long";
    }

    if (formData.payout_limit_amount === undefined || formData.payout_limit_amount < 0) {
      errors.payout_limit_amount = "Payout limit amount must be a positive number";
    }

    if (formData.winning_ticket_expiration_days === undefined || formData.winning_ticket_expiration_days < 1) {
      errors.winning_ticket_expiration_days = "Winning ticket expiration days must be at least 1";
    }

    if (formData.password_reset_token_lifetime_hours === undefined || formData.password_reset_token_lifetime_hours < 1) {
      errors.password_reset_token_lifetime_hours = "Password reset token lifetime must be at least 1 hour";
    }

    if (formData.retailer_activity_days_threshold === undefined || formData.retailer_activity_days_threshold < 1) {
      errors.retailer_activity_days_threshold = "Retailer activity days threshold must be at least 1";
    }

    if (formData.lmc_commission === undefined || formData.lmc_commission < 0) {
      errors.lmc_commission = "LMC commission must be a non-negative percentage";
    }
    if (formData.retailer_bonus === undefined || formData.retailer_bonus < 0) {
      errors.retailer_bonus = "Retailer bonus must be a non-negative percentage";
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    try {
      setIsLoading(true);
      setError("");
      setSuccess("");

      // Attempt to update the retailer deposit bonus tier on the separate bonus backend
      try {
        const tiers = await bonusAPI.listBonusTiers();
        // The bonus tiers returned by your backend may not include a name field.
        // Prefer a tier with 'retailer' in the name, otherwise fall back to the first tier.
        let retailerTier = tiers.find((t: BonusTier) => t.name && String(t.name).toLowerCase().includes('retailer'));
        if (!retailerTier && tiers.length > 0) {
          retailerTier = tiers[0];
        }

        const bonusPayload = { bonus_percentage: formData.retailer_bonus };

        if (retailerTier) {
          try {
            await bonusAPI.updateBonusTier(retailerTier.id, bonusPayload as unknown as Partial<BonusTier>);
          } catch (fetchErr) {
            console.warn('Failed to PUT bonus to second-backend:', fetchErr);
            setError(prev => prev ? prev + ' | Failed to update bonus tier on bonus backend.' : 'Failed to update bonus tier on bonus backend.');
          }
        } else {
          // No retailer tier found; cannot update bonus tier
        }
      } catch (tierErr) {
        console.warn('Failed to fetch bonus tiers:', tierErr);
        setError(prev => prev ? prev + ' | Failed to update bonus tier.' : 'Failed to update bonus tier.');
      }

      // Remove retailer_bonus from the settings payload so it's not sent to the system settings endpoint
      const { retailer_bonus: _retailer_bonus, ...settingsPayload } = formData;

      const updatedSettings = await systemSettingsAPI.updateSystemSettings(settingsPayload as UpdateSystemSettingsPayload);
      setSettings(updatedSettings);
      setSuccess("System settings updated successfully!");

      // Clear success message after 5 seconds
      setTimeout(() => {
        setSuccess("");
      }, 5000);
    } catch (err) {
      setError(handleAPIError(err));
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoadingData) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#1e3a70]"></div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          System Settings
        </h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          Configure system-wide settings including security, payouts, and operational parameters.
        </p>
      </div>

      {/* Success Message */}
      {success && (
        <div className="mb-6 rounded-lg bg-green-50 p-4 border border-green-200 dark:bg-green-900/20 dark:border-green-800">
          <div className="flex items-center">
            <CheckCircleIcon className="h-5 w-5 text-green-400" />
            <div className="ml-3">
              <p className="text-sm font-medium text-green-800 dark:text-green-400">
                {success}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="mb-6 rounded-lg bg-red-50 p-4 border border-red-200 dark:bg-red-900/20 dark:border-red-800">
          <div className="flex items-center">
            <InfoIcon className="h-5 w-5 text-red-400" />
            <div className="ml-3">
              <p className="text-sm font-medium text-red-800 dark:text-red-400">
                {error}
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-gray-800 shadow-sm rounded-lg border border-gray-200 dark:border-gray-700">
        <div className="px-6 py-8">
          <Form onSubmit={handleSubmit} className="space-y-6">
            {/* General Kiosk Password */}
            <div>
              <Label htmlFor="general_kiosk_password">
                General Kiosk Password *
              </Label>
              <Input
                type="password"
                id="general_kiosk_password"
                name="general_kiosk_password"
                placeholder="Enter general kiosk password"
                defaultValue={formData.general_kiosk_password}
                onChange={handleInputChange}
                error={!!validationErrors.general_kiosk_password}
                hint={validationErrors.general_kiosk_password}
                className="mt-1"
              />
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                This password will be used for general kiosk access across the system.
              </p>
            </div>

            {/* Payout Limit Amount */}
            <div>
              <Label htmlFor="payout_limit_amount">
                Payout Limit Amount (GHS) *
              </Label>
              <Input
                type="number"
                id="payout_limit_amount"
                name="payout_limit_amount"
                placeholder="0.00"
                defaultValue={formData.payout_limit_amount}
                onChange={handleInputChange}
                min="0"
                step={0.01}
                error={!!validationErrors.payout_limit_amount}
                hint={validationErrors.payout_limit_amount}
                className="mt-1"
              />
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Maximum amount that can be paid out in a single transaction.
              </p>
            </div>

            {/* Winning Ticket Expiration Days */}
            <div>
              <Label htmlFor="winning_ticket_expiration_days">
                Winning Ticket Expiration (Days) *
              </Label>
              <Input
                type="number"
                id="winning_ticket_expiration_days"
                name="winning_ticket_expiration_days"
                placeholder="0"
                defaultValue={formData.winning_ticket_expiration_days}
                onChange={handleInputChange}
                min="1"
                step={1}
                error={!!validationErrors.winning_ticket_expiration_days}
                hint={validationErrors.winning_ticket_expiration_days}
                className="mt-1"
              />
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Number of days after which winning tickets expire and cannot be claimed.
              </p>
            </div>

            {/* Password Reset Token Lifetime Hours */}
            <div>
              <Label htmlFor="password_reset_token_lifetime_hours">
                Password Reset Token Lifetime (Hours) *
              </Label>
              <Input
                type="number"
                id="password_reset_token_lifetime_hours"
                name="password_reset_token_lifetime_hours"
                placeholder="0"
                defaultValue={formData.password_reset_token_lifetime_hours}
                onChange={handleInputChange}
                min="1"
                step={1}
                error={!!validationErrors.password_reset_token_lifetime_hours}
                hint={validationErrors.password_reset_token_lifetime_hours}
                className="mt-1"
              />
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                How long password reset tokens remain valid before expiring.
              </p>
            </div>

            {/* Retailer Activity Days Threshold */}
            <div>
              <Label htmlFor="retailer_activity_days_threshold">
                Retailer Activity Days Threshold *
              </Label>
              <Input
                type="number"
                id="retailer_activity_days_threshold"
                name="retailer_activity_days_threshold"
                placeholder="0"
                defaultValue={formData.retailer_activity_days_threshold}
                onChange={handleInputChange}
                min="1"
                step={1}
                error={!!validationErrors.retailer_activity_days_threshold}
                hint={validationErrors.retailer_activity_days_threshold}
                className="mt-1"
              />
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Number of days of inactivity after which a retailer is considered inactive.
              </p>
            </div>

            {/* LMC Commission */}
            <div>
              <Label htmlFor="lmc_commission">
                LMC Commission (%)
              </Label>
              <Input
                type="number"
                id="lmc_commission"
                name="lmc_commission"
                placeholder="0"
                defaultValue={formData.lmc_commission}
                onChange={handleInputChange}
                min="0"
                step={0.01}
                error={!!validationErrors.lmc_commission}
                hint={validationErrors.lmc_commission}
                className="mt-1"
              />
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                General commission percentage applied to LMCs (e.g., 5 for 5%).
              </p>
            </div>

            <div>
              <Label htmlFor="retailer_bonus">
                Retailer Bonus (%)
              </Label>
              <Input
                type="number"
                id="retailer_bonus"
                name="retailer_bonus"
                placeholder="0"
                defaultValue={formData.retailer_bonus}
                onChange={handleInputChange}
                min="0"
                step={0.01}
                error={!!validationErrors.retailer_bonus}
                hint={validationErrors.retailer_bonus}
                className="mt-1"
              />
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Percentage applied to retailer deposits as bonus (e.g., 5 for 5%).
              </p>
            </div>

            {/* Submit Button */}
            <div className="flex justify-end pt-6 border-t border-gray-200 dark:border-gray-700">
              <button
                type="submit"
                disabled={isLoading}
                className={`inline-flex items-center px-6 py-3 border border-transparent text-sm font-medium rounded-lg shadow-sm text-white bg-[#1e3a70] hover:bg-[#163057] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#1e3a70] dark:bg-[#1e3a70] dark:hover:bg-[#163057] ${
                  isLoading ? "opacity-50 cursor-not-allowed" : ""
                }`}
              >
                {isLoading ? (
                  <>
                    <svg
                      className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                    Saving...
                  </>
                ) : (
                  "Save Settings"
                )}
              </button>
            </div>
          </Form>
        </div>
      </div>

      {/* Current Settings Display */}
      {settings && (
        <div className="mt-8 bg-gray-50 dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white">
              Current Settings
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Overview of the current system configuration
            </p>
          </div>
          <div className="px-6 py-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">
                Payout Limit
              </dt>
              <dd className="mt-1 text-sm text-gray-900 dark:text-white">
                GHS {settings.payout_limit_amount.toLocaleString()}
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">
                Ticket Expiration
              </dt>
              <dd className="mt-1 text-sm text-gray-900 dark:text-white">
                {settings.winning_ticket_expiration_days} days
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">
                Reset Token Lifetime
              </dt>
              <dd className="mt-1 text-sm text-gray-900 dark:text-white">
                {settings.password_reset_token_lifetime_hours} hours
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">
                Retailer Activity Threshold
              </dt>
              <dd className="mt-1 text-sm text-gray-900 dark:text-white">
                {settings.retailer_activity_days_threshold} days
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">
                Kiosk Password Status
              </dt>
              <dd className="mt-1 text-sm text-gray-900 dark:text-white">
                {settings.general_kiosk_password ? "Configured" : "Not Set"}
              </dd>
            </div>
            {settings.lmc_commission !== undefined && (
              <div>
                <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">
                  LMC Commission
                </dt>
                <dd className="mt-1 text-sm text-gray-900 dark:text-white">
                  {settings.lmc_commission}%
                </dd>
              </div>
            )}
            {settings.retailer_bonus !== undefined && (
              <div>
                <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">
                  Retailer Bonus
                </dt>
                <dd className="mt-1 text-sm text-gray-900 dark:text-white">
                  {settings.retailer_bonus}%
                </dd>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default SystemSettingsPage;
