// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react';
import { RouterProvider } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import '../i18n';
import { router } from './router';
import { useAuth } from '../store/authStore';

vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
afterEach(() => { cleanup(); errors.mockClear(); });

const routes = {
  'admin@demo.be': ['dashboard', 'operators', 'operator-requests', 'operators/OP-003', 'vehicles', 'vehicles/V2', 'drivers', 'drivers/D1', 'trips', 'trips/T1', 'revenue', 'revenue/OP-001', 'reports', 'notifications', 'settings'].map((p) => `/admin/${p}`),
  'brussels@demo.be': ['dashboard', 'company', 'vehicles', 'vehicles/add', 'vehicles/V1', 'vehicles/V1/edit', 'driver-requests', 'driver-requests/M3', 'drivers', 'drivers/D1', 'assignments', 'trips', 'trips/T1', 'earnings', 'reports', 'notifications', 'settings'].map((p) => `/operator/${p}`),
};

describe('every route renders', () => {
  for (const [email, paths] of Object.entries(routes)) {
    it.each(paths)(`${email} %s`, async (path) => {
      useAuth.getState().login(email);
      const { container } = render(<RouterProvider router={router} />);
      await act(() => router.navigate(path));
      expect(router.state.location.pathname).toBe(path);
      expect(container.querySelector('main')?.textContent?.length).toBeGreaterThan(20);
      expect(errors).not.toHaveBeenCalled();
    });
  }
  it('blocks an operator from another company’s trip', async () => {
    useAuth.getState().login('brussels@demo.be');
    render(<RouterProvider router={router} />);
    await act(() => router.navigate('/operator/trips/T3'));
    expect(router.state.location.pathname).toBe('/operator/trips');
  });
});
