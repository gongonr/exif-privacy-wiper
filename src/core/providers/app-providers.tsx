import React from 'react';

import { BillingProvider, useBilling } from '@/core/billing/billing-context';
import { I18nProvider, useI18n } from '@/core/i18n/i18n-context';
import { UsageProvider } from '@/core/usage/usage-context';

function BillingAndUsageBridge({ children }: { children: React.ReactNode }) {
  const { language } = useI18n();
  return (
    <BillingProvider language={language}>
      <UsageBridge>{children}</UsageBridge>
    </BillingProvider>
  );
}

function UsageBridge({ children }: { children: React.ReactNode }) {
  const { isPro } = useBilling();
  return <UsageProvider isPro={isPro}>{children}</UsageProvider>;
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <I18nProvider>
      <BillingAndUsageBridge>{children}</BillingAndUsageBridge>
    </I18nProvider>
  );
}
