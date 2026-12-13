import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { withSentryConfig } from '@sentry/nextjs/config';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const packagesDir = path.resolve(__dirname, '../../packages');

/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@manga/design-system', '@manga/api-contract', '@manga/portal-core'],
  async rewrites() {
    return [
      { source: '/admin', destination: '/' },
      { source: '/admin/live-ops', destination: '/' },
      { source: '/live-ops', destination: '/' },
      { source: '/admin/verifications', destination: '/doctors' },
      { source: '/verifications', destination: '/doctors' },
      { source: '/admin/compliance', destination: '/redirects' },
      { source: '/compliance', destination: '/redirects' },
      { source: '/admin/bookings', destination: '/bookings' },
      { source: '/admin/disputes', destination: '/bookings' },
      { source: '/disputes', destination: '/bookings' },
      { source: '/admin/analytics', destination: '/analytics' },
      { source: '/admin/staff', destination: '/staff' },
      { source: '/admin/auth', destination: '/auth' },
      { source: '/admin/users', destination: '/users' },
      { source: '/admin/activity', destination: '/activity' },
      { source: '/admin/settings', destination: '/settings' },
      { source: '/admin/profile', destination: '/profile' },
      { source: '/admin/locations', destination: '/locations' },
      { source: '/admin/support', destination: '/support' },
      { source: '/admin/communications', destination: '/communications' },
    ];
  },
  webpack(config) {
    config.resolve.alias = {
      ...config.resolve.alias,
      '@manga/design-system$': path.join(packagesDir, 'design-system/src/index.ts'),
      '@manga/design-system/tokens$': path.join(packagesDir, 'design-system/src/tokens/index.ts'),
      '@manga/design-system/native$': path.join(packagesDir, 'design-system/src/native/index.ts'),
      '@manga/design-system/theme.css$': path.join(packagesDir, 'design-system/src/theme.css'),
      '@manga/api-contract$': path.join(packagesDir, 'api-contract/src/index.ts'),
      '@manga/api-contract/triage$': path.join(
        packagesDir,
        'api-contract/src/triage.contract.ts',
      ),
      '@manga/portal-core': path.join(packagesDir, 'portal-core/src'),
    };
    return config;
  },
};

export default withSentryConfig(nextConfig, {
  org: 'manga-healthcare',
  project: 'manga-healthcare',
  silent: !process.env.CI,
  widenClientFileUpload: true,
  webpack: {
    treeshake: {
      removeDebugLogging: true,
    },
  },
});
