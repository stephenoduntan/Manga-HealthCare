import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

/**
 * Paystack payment gateway adapter (Card, Bank Transfer, USSD + HMAC SHA-512 webhook verification).
 */
@Injectable()
export class PaystackAdapter {
  private readonly logger = new Logger(PaystackAdapter.name);
  private readonly baseUrl = 'https://api.paystack.co';
  private cachedBanks: { items: Array<{ name: string; code: string }>; fetchedAt: number } | null =
    null;

  constructor(private readonly configService: ConfigService) {}

  private getFallbackBanks(): Array<{ name: string; code: string }> {
    return [
      { name: 'Access Bank', code: '044' },
      { name: 'Fidelity Bank', code: '070' },
      { name: 'First Bank of Nigeria', code: '011' },
      { name: 'First City Monument Bank', code: '214' },
      { name: 'Guaranty Trust Bank', code: '058' },
      { name: 'Kuda Bank', code: '50211' },
      { name: 'Moniepoint MFB', code: '50515' },
      { name: 'OPay Digital Services Limited (OPay)', code: '999992' },
      { name: 'PalmPay', code: '999991' },
      { name: 'Polaris Bank', code: '076' },
      { name: 'Stanbic IBTC Bank', code: '221' },
      { name: 'Sterling Bank', code: '232' },
      { name: 'Union Bank of Nigeria', code: '032' },
      { name: 'United Bank For Africa', code: '033' },
      { name: 'Wema Bank', code: '035' },
      { name: 'Zenith Bank', code: '057' },
    ];
  }

  async listNigerianBanks(): Promise<Array<{ name: string; code: string }>> {
    if (this.cachedBanks && Date.now() - this.cachedBanks.fetchedAt < 60 * 60 * 1000) {
      return this.cachedBanks.items;
    }

    const secretKey = this.configService.get<string>('PAYSTACK_SECRET_KEY')?.trim();
    if (!secretKey || secretKey.includes('...')) {
      return this.getFallbackBanks();
    }

    try {
      const response = await fetch(`${this.baseUrl}/bank?country=nigeria`, {
        headers: { Authorization: `Bearer ${secretKey}` },
      });
      const json: any = await response.json();
      if (json?.status && Array.isArray(json?.data) && json.data.length > 0) {
        const mapped = json.data
          .filter((b: any) => b?.active !== false && b?.name && b?.code)
          .map((b: any) => ({
            name: String(b.name),
            code: String(b.code),
          }));
        if (mapped.length > 0) {
          this.cachedBanks = { items: mapped, fetchedAt: Date.now() };
          return mapped;
        }
      }
    } catch (err: any) {
      this.logger.warn(`Paystack bank list fetch failed: ${err?.message}`);
    }

    return this.getFallbackBanks();
  }

  async resolveBankAccount(
    accountNumber: string,
    bankCode: string,
  ): Promise<{
    resolved: boolean;
    account_name?: string;
    account_number?: string;
    bank_code?: string;
    message?: string;
  }> {
    const cleanAcc = (accountNumber || '').replace(/\D/g, '');
    const cleanCode = (bankCode || '').trim();
    if (cleanAcc.length !== 10 || !cleanCode) {
      return {
        resolved: false,
        message: 'Provide a valid 10-digit NUBAN account number and select a bank.',
      };
    }

    const secretKey = this.configService.get<string>('PAYSTACK_SECRET_KEY')?.trim();
    if (!secretKey || secretKey.includes('...')) {
      return {
        resolved: false,
        message: 'Paystack API key not configured for live account lookup; enter account holder name manually.',
      };
    }

    try {
      const response = await fetch(
        `${this.baseUrl}/bank/resolve?account_number=${encodeURIComponent(cleanAcc)}&bank_code=${encodeURIComponent(cleanCode)}`,
        {
          headers: { Authorization: `Bearer ${secretKey}` },
        },
      );
      const json: any = await response.json();
      if (json?.status && json?.data?.account_name) {
        return {
          resolved: true,
          account_name: String(json.data.account_name),
          account_number: String(json.data.account_number || cleanAcc),
          bank_code: cleanCode,
        };
      }
      return {
        resolved: false,
        message:
          json?.message ||
          'Unable to verify account details with bank right now. You may confirm manually.',
      };
    } catch (err: any) {
      this.logger.warn(`Paystack bank resolve error: ${err?.message}`);
      return {
        resolved: false,
        message: 'Bank verification service temporarily unavailable; enter account name manually.',
      };
    }
  }

  isConfigured(): boolean {
    const secretKey = this.configService.get<string>('PAYSTACK_SECRET_KEY')?.trim();
    return Boolean(secretKey && !secretKey.includes('...') && !secretKey.includes('_mock_'));
  }

  async initializeTransaction(params: {
    email: string;
    amountNaira: number;
    reference: string;
    channels?: Array<'card' | 'bank_transfer' | 'ussd'>;
    callbackUrl?: string;
    metadata?: Record<string, unknown>;
  }): Promise<{ authorization_url: string; access_code: string; reference: string; live: boolean }> {
    const secretKey = this.configService.get<string>('PAYSTACK_SECRET_KEY');
    if (!secretKey || secretKey.includes('...')) {
      return {
        authorization_url: `https://checkout.paystack.com/${params.reference}`,
        access_code: `mock_ps_${params.reference.slice(-8)}`,
        reference: params.reference,
        live: false,
      };
    }

    try {
      const response = await fetch(`${this.baseUrl}/transaction/initialize`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${secretKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: params.email,
          amount: Math.round(params.amountNaira * 100), // Kobo
          reference: params.reference,
          channels: params.channels || ['card', 'bank_transfer', 'ussd'],
          ...(params.callbackUrl ? { callback_url: params.callbackUrl } : {}),
          metadata: params.metadata,
        }),
      });
      const json: any = await response.json();
      if (json?.status && json?.data?.authorization_url) {
        return {
          authorization_url: json.data.authorization_url,
          access_code: json.data.access_code,
          reference: json.data.reference || params.reference,
          live: true,
        };
      }
      this.logger.warn(`Paystack initialize fallback: ${json?.message}`);
    } catch (err: any) {
      this.logger.warn(`Paystack initialize request failed: ${err?.message}`);
    }

    return {
      authorization_url: `https://checkout.paystack.com/${params.reference}`,
      access_code: `fallback_ps_${params.reference.slice(-8)}`,
      reference: params.reference,
      live: false,
    };
  }

  async verifyTransaction(
    reference: string,
  ): Promise<{
    verified: boolean;
    status: string;
    live: boolean;
    amount_kobo?: number;
    currency?: string;
  }> {
    const secretKey = this.configService.get<string>('PAYSTACK_SECRET_KEY');
    if (!secretKey || secretKey.includes('...')) {
      return { verified: true, status: 'success', live: false };
    }

    try {
      const response = await fetch(`${this.baseUrl}/transaction/verify/${encodeURIComponent(reference)}`, {
        headers: { Authorization: `Bearer ${secretKey}` },
      });
      const json: any = await response.json();
      if (json?.status && json?.data?.status === 'success') {
        return {
          verified: true,
          status: 'success',
          live: true,
          amount_kobo: typeof json.data.amount === 'number' ? json.data.amount : undefined,
          currency: json.data.currency || 'NGN',
        };
      }
      return { verified: false, status: json?.data?.status || 'failed', live: true };
    } catch (err: any) {
      this.logger.warn(`Paystack verify request failed: ${err?.message}`);
      return { verified: false, status: 'gateway_error', live: true };
    }
  }

  verifyWebhookSignature(rawBody: unknown, signatureHeader?: string): boolean {
    const secret = (
      this.configService.get<string>('PAYSTACK_WEBHOOK_SECRET') ||
      this.configService.get<string>('PAYSTACK_SECRET_KEY')
    )?.trim();

    if (!secret || secret.includes('...') || secret.includes('_mock_')) {
      return process.env.NODE_ENV !== 'production';
    }
    if (!signatureHeader) {
      return false;
    }

    const serialized: Buffer | string = Buffer.isBuffer(rawBody)
      ? rawBody
      : typeof rawBody === 'string'
      ? rawBody
      : JSON.stringify(rawBody ?? {});
    const expected = crypto.createHmac('sha512', secret).update(serialized).digest('hex');
    try {
      return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signatureHeader));
    } catch {
      return false;
    }
  }

  async refundTransaction(params: {
    reference: string;
    amountNaira?: number;
    customerNote?: string;
    merchantNote?: string;
  }): Promise<{
    refunded: boolean;
    live: boolean;
    amount_kobo?: number;
    status: string;
    message?: string;
  }> {
    const amountKobo =
      typeof params.amountNaira === 'number' && params.amountNaira > 0
        ? Math.round(params.amountNaira * 100)
        : undefined;
    const secretKey = this.configService.get<string>('PAYSTACK_SECRET_KEY')?.trim();
    if (!secretKey || secretKey.includes('...') || secretKey.includes('_mock_')) {
      return {
        refunded: true,
        live: false,
        amount_kobo: amountKobo,
        status: 'processed_sandbox',
        message: 'Paystack refund simulated in sandbox mode.',
      };
    }

    try {
      const response = await fetch(`${this.baseUrl}/refund`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${secretKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          transaction: params.reference,
          ...(amountKobo ? { amount: amountKobo } : {}),
          ...(params.customerNote ? { customer_note: params.customerNote } : {}),
          ...(params.merchantNote ? { merchant_note: params.merchantNote } : {}),
        }),
      });
      const json: any = await response.json();
      if (json?.status) {
        return {
          refunded: true,
          live: true,
          amount_kobo: amountKobo,
          status: String(json?.data?.status || 'pending'),
          message: json?.message,
        };
      }
      this.logger.warn(`Paystack refund unsuccessful for ${params.reference}: ${json?.message}`);
      return {
        refunded: false,
        live: true,
        amount_kobo: amountKobo,
        status: 'failed',
        message: json?.message || 'Paystack refund rejected',
      };
    } catch (err: any) {
      this.logger.warn(`Paystack refund request error: ${err?.message}`);
      return {
        refunded: false,
        live: true,
        amount_kobo: amountKobo,
        status: 'gateway_error',
        message: err?.message || 'Paystack refund error',
      };
    }
  }
}
