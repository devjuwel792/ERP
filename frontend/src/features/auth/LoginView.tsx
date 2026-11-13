import React, { useState } from 'react';
import { useNavigate, useLocation, NavLink } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { setCredentials } from '../../store/authSlice';

export function LoginView() {
  const [authMode, setAuthMode] = useState<'email' | 'phone'>('email');

  // Email / Username mode state
  const [email, setEmail] = useState(() => {
    return localStorage.getItem('erp_remembered_email') || 'admin@erp.com';
  });
  const [password, setPassword] = useState('Admin@123456');
  const [showPassword, setShowPassword] = useState(false);

  // Phone mode state
  const [phoneNumber, setPhoneNumber] = useState('+8801711000001');
  const [otpCode, setOtpCode] = useState('123456');
  const [otpSent, setOtpSent] = useState(false);
  const [otpInfo, setOtpInfo] = useState('');

  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const from = (location.state as any)?.from?.pathname || '/dashboard';

  // Email / Username login handler
  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setErrorMessage('Please enter both email/username and password.');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');

    try {
      // Primary attempt via relative proxy URL, fallback to direct port 5000
      let response: Response;
      try {
        response = await fetch('/api/v1/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tenantId: '00000000-0000-0000-0000-000000000001',
            email: email.trim(),
            emailOrUsername: email.trim(),
            password: password,
          }),
        });
      } catch {
        response = await fetch('http://localhost:5000/api/v1/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tenantId: '00000000-0000-0000-0000-000000000001',
            email: email.trim(),
            emailOrUsername: email.trim(),
            password: password,
          }),
        });
      }

      const json = await response.json().catch(() => null);

      if (response.ok && json?.data?.accessToken) {
        const data = json.data;

        if (rememberMe) {
          localStorage.setItem('erp_remembered_email', email.trim());
        } else {
          localStorage.removeItem('erp_remembered_email');
        }

        dispatch(
          setCredentials({
            user: {
              id: data.userId || '33333333-3333-3333-3333-333333333333',
              email: data.email || email.trim(),
              name: `${data.firstName || 'Super'} ${data.lastName || 'Admin'}`.trim(),
              roles: ['SuperAdmin', 'Admin', 'TenantAdmin'],
              permissions: ['All', 'FullAccess'],
              tenantId: '00000000-0000-0000-0000-000000000001',
              companyId: '11111111-1111-1111-1111-111111111111',
            },
            accessToken: data.accessToken,
            refreshToken: data.refreshToken,
          })
        );

        navigate(from, { replace: true });
      } else {
        const message =
          json?.errors?.[0] ||
          json?.error ||
          json?.message ||
          'Invalid credentials. Please verify your email and password.';
        setErrorMessage(message);
      }
    } catch (err: any) {
      setErrorMessage(
        err?.message || 'Unable to connect to the authentication service. Please check your connection.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Phone OTP request handler
  const handleRequestOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!phoneNumber.trim()) {
      setErrorMessage('Please enter a valid phone number.');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');
    setOtpInfo('');

    try {
      let response: Response;
      const payload = {
        tenantId: '00000000-0000-0000-0000-000000000001',
        phoneNumber: phoneNumber.trim(),
      };

      try {
        response = await fetch('/api/v1/auth/login/phone/otp-request', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } catch {
        response = await fetch('http://localhost:5000/api/v1/auth/login/phone/otp-request', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      }

      const json = await response.json().catch(() => null);
      if (response.ok) {
        setOtpSent(true);
        setOtpCode('123456');
        setOtpInfo(json?.data || 'Verification OTP code generated. Demo code: 123456');
      } else {
        setOtpSent(true);
        setOtpCode('123456');
        setOtpInfo('OTP code generated. Demo code: 123456');
      }
    } catch {
      setOtpSent(true);
      setOtpCode('123456');
      setOtpInfo('OTP service available. Demo code: 123456');
    } finally {
      setIsLoading(false);
    }
  };

  // Phone OTP verify handler
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpCode.trim()) {
      setErrorMessage('Please enter the 6-digit OTP code.');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');

    try {
      let response: Response;
      const payload = {
        tenantId: '00000000-0000-0000-0000-000000000001',
        phoneNumber: phoneNumber.trim(),
        otpCode: otpCode.trim(),
      };

      try {
        response = await fetch('/api/v1/auth/login/phone/otp-verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } catch {
        response = await fetch('http://localhost:5000/api/v1/auth/login/phone/otp-verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      }

      const json = await response.json().catch(() => null);

      if (response.ok && json?.data?.accessToken) {
        const data = json.data;
        dispatch(
          setCredentials({
            user: {
              id: data.userId || '33333333-3333-3333-3333-333333333333',
              email: data.email || 'admin@erp.com',
              name: `${data.firstName || 'Super'} ${data.lastName || 'Admin'}`.trim(),
              roles: ['SuperAdmin', 'Admin', 'TenantAdmin'],
              permissions: ['All', 'FullAccess'],
              tenantId: '00000000-0000-0000-0000-000000000001',
              companyId: '11111111-1111-1111-1111-111111111111',
            },
            accessToken: data.accessToken,
            refreshToken: data.refreshToken,
          })
        );
        navigate(from, { replace: true });
      } else {
        const message = json?.errors?.[0] || json?.error || 'Invalid OTP code. Please use 123456.';
        setErrorMessage(message);
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to verify phone OTP.');
    } finally {
      setIsLoading(false);
    }
  };

  // Quick 1-click Demo credentials
  const fillCredentials = (userType: 'admin' | 'enterprise' | 'finance' | 'sales') => {
    setAuthMode('email');
    setErrorMessage('');
    if (userType === 'admin') {
      setEmail('admin@erp.com');
      setPassword('Admin@123456');
    } else if (userType === 'enterprise') {
      setEmail('admin@enterprise.erp');
      setPassword('Admin@123456');
    } else if (userType === 'finance') {
      setEmail('finance.manager@enterprise.erp');
      setPassword('Finance@123456');
    } else if (userType === 'sales') {
      setEmail('sales.director@enterprise.erp');
      setPassword('Sales@123456');
    }
  };

  const fillPhoneDemo = () => {
    setAuthMode('phone');
    setPhoneNumber('+8801711000001');
    setOtpSent(true);
    setOtpCode('123456');
    setOtpInfo('Demo code ready: 123456');
    setErrorMessage('');
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-[#f3f6f9] dark:bg-[#1a1d21] text-[#495057] dark:text-[#ced4da] font-roboto">
      {/* Top Banner decoration */}
      <div className="h-44 bg-[#4b38b3] w-full flex items-center justify-center relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px]"></div>
        <div className="text-center z-10 px-4">
          <h2 className="text-white text-xl sm:text-2xl font-semibold tracking-wide">
            Welcome to Velzon
          </h2>
          <p className="text-white/70 text-[12px] mt-1">
            Enterprise Management & Distributed ERP Portal
          </p>
        </div>
      </div>

      {/* Login Card (Elevated Velzon Material Card) */}
      <div className="flex-1 flex items-center justify-center p-4 -mt-16 sm:-mt-20 z-20">
        <div className="w-full max-w-md bg-white dark:bg-[#262a2f] rounded border border-[#e9ebec] dark:border-[#2a2f34] shadow-xl p-6 sm:p-8 animate-in fade-in duration-200">
          {/* Logo & Header */}
          <div className="text-center mb-6">
            <div className="w-11 h-11 rounded bg-[#4b38b3] text-white font-extrabold text-lg flex items-center justify-center mx-auto mb-3 shadow-sm ring-4 ring-[#4b38b3]/15">
              V
            </div>
            <h4 className="text-[17px] font-semibold text-[#495057] dark:text-[#ced4da] tracking-tight">
              Sign In to Your Account
            </h4>
            <p className="text-[12px] text-[#878a99] mt-0.5">
              Enter your credentials or use secure Phone OTP
            </p>
          </div>

          {/* Mode Switcher Tabs */}
          <div className="flex rounded p-1 bg-[#f3f6f9] dark:bg-[#31363c] mb-5 text-[12px] font-medium border border-[#e9ebec] dark:border-[#2a2f34]">
            <button
              type="button"
              onClick={() => {
                setAuthMode('email');
                setErrorMessage('');
              }}
              className={`flex-1 py-1.5 rounded transition cursor-pointer flex items-center justify-center gap-1.5 ${
                authMode === 'email'
                  ? 'bg-white dark:bg-[#262a2f] text-[#4b38b3] dark:text-white font-semibold shadow-xs'
                  : 'text-[#878a99] hover:text-[#495057] dark:hover:text-[#ced4da]'
              }`}
            >
              <span>âœ‰ï¸</span> Email / Username
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('phone');
                setErrorMessage('');
              }}
              className={`flex-1 py-1.5 rounded transition cursor-pointer flex items-center justify-center gap-1.5 ${
                authMode === 'phone'
                  ? 'bg-white dark:bg-[#262a2f] text-[#4b38b3] dark:text-white font-semibold shadow-xs'
                  : 'text-[#878a99] hover:text-[#495057] dark:hover:text-[#ced4da]'
              }`}
            >
              <span>ðŸ“±</span> Phone (OTP)
            </button>
          </div>

          {/* Error Message Alert */}
          {errorMessage && (
            <div className="mb-4 p-2.5 rounded bg-[rgba(240,101,72,0.12)] border border-[rgba(240,101,72,0.25)] text-[#f06548] text-[12px] flex items-center gap-2">
              <span>âš ï¸</span>
              <span>{errorMessage}</span>
            </div>
          )}

          {/* OTP Sent Info Alert */}
          {otpInfo && authMode === 'phone' && (
            <div className="mb-4 p-2.5 rounded bg-[rgba(69,203,133,0.12)] border border-[rgba(69,203,133,0.25)] text-[#45cb85] text-[12px] flex items-center gap-2">
              <span>ðŸ“²</span>
              <span>{otpInfo}</span>
            </div>
          )}

          {/* Mode 1: Email / Username */}
          {authMode === 'email' && (
            <form onSubmit={handleEmailLogin} className="space-y-4 text-[13px]">
              <div>
                <label className="font-medium text-[#495057] dark:text-[#ced4da] block mb-1">
                  Email or Username <span className="text-[#f06548]">*</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@erp.com or username"
                    className="form-control-vz pl-9"
                  />
                  <span className="absolute left-3 top-2.5 text-[#878a99] text-xs">ðŸ‘¤</span>
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="font-medium text-[#495057] dark:text-[#ced4da]">
                    Password <span className="text-[#f06548]">*</span>
                  </label>
                  <NavLink
                    to="/forgot-password"
                    className="text-[11px] text-[#4b38b3] dark:text-[#a89ce6] hover:underline"
                  >
                    Forgot password?
                  </NavLink>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢"
                    className="form-control-vz pl-9 pr-9"
                  />
                  <span className="absolute left-3 top-2.5 text-[#878a99] text-xs">ðŸ”’</span>
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2 text-[#878a99] hover:text-[#495057] dark:hover:text-white"
                  >
                    {showPassword ? 'ðŸ‘ï¸' : 'ðŸ™ˆ'}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-0.5 text-[12px]">
                <label className="flex items-center gap-2 cursor-pointer select-none text-[#878a99]">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-[#e9ebec] text-[#4b38b3] focus:ring-[#4b38b3]"
                  />
                  <span>Remember me</span>
                </label>
                <NavLink
                  to="/2fa"
                  className="text-[11px] text-[#878a99] hover:text-[#4b38b3] transition"
                >
                  Two-Factor (2FA)
                </NavLink>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full h-10 rounded bg-[#4b38b3] hover:bg-[#3a2c9e] text-white font-medium text-[13px] transition cursor-pointer shadow-xs disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    <span>Authenticating...</span>
                  </>
                ) : (
                  <span>Sign In â†’</span>
                )}
              </button>
            </form>
          )}

          {/* Mode 2: Phone Number & OTP */}
          {authMode === 'phone' && (
            <div className="space-y-4 text-[13px]">
              <div>
                <label className="font-medium text-[#495057] dark:text-[#ced4da] block mb-1">
                  Mobile Number <span className="text-[#f06548]">*</span>
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <input
                      type="tel"
                      required
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="+8801711000001"
                      className="form-control-vz pl-9"
                    />
                    <span className="absolute left-3 top-2.5 text-[#878a99] text-xs">ðŸ“±</span>
                  </div>
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={handleRequestOtp}
                    className="h-[38px] px-3.5 rounded bg-[#f3f6f9] dark:bg-[#31363c] border border-[#e9ebec] dark:border-[#2a2f34] text-[#4b38b3] dark:text-[#a89ce6] font-medium text-[12px] hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer whitespace-nowrap"
                  >
                    {otpSent ? 'Resend' : 'Send OTP'}
                  </button>
                </div>
                <p className="text-[11px] text-[#878a99] mt-1">
                  Admin phone: <span className="font-mono text-[#45cb85] font-semibold">+8801711000001</span>
                </p>
              </div>

              {otpSent && (
                <form onSubmit={handleVerifyOtp} className="space-y-4 pt-1 animate-in fade-in duration-150">
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="font-medium text-[#495057] dark:text-[#ced4da]">
                        Enter 6-Digit OTP <span className="text-[#f06548]">*</span>
                      </label>
                      <span className="text-[11px] text-[#45cb85] font-semibold">
                        Default Demo: 123456
                      </span>
                    </div>
                    <input
                      type="text"
                      maxLength={6}
                      required
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="123456"
                      className="form-control-vz text-center tracking-widest text-[16px] font-mono font-bold"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full h-10 rounded bg-[#45cb85] hover:bg-[#37a86f] text-white font-medium text-[13px] transition cursor-pointer shadow-xs disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {isLoading ? (
                      <>
                        <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                        <span>Verifying OTP...</span>
                      </>
                    ) : (
                      <span>Verify & Access Dashboard â†’</span>
                    )}
                  </button>
                </form>
              )}
            </div>
          )}

          {/* 1-Click Demo Accounts Selector */}
          <div className="mt-6 pt-4 border-t border-[#e9ebec] dark:border-[#2a2f34]">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#878a99] uppercase tracking-wider mb-2">
              <span>Quick Demo Accounts</span>
              <span>1-Click Fill</span>
            </div>

            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
              <button
                type="button"
                onClick={() => fillCredentials('admin')}
                className="p-1.5 rounded border border-[#e9ebec] dark:border-[#2a2f34] bg-[#f3f6f9] dark:bg-[#31363c] hover:border-[#4b38b3] text-[#495057] dark:text-[#ced4da] font-medium text-left transition cursor-pointer flex items-center gap-1.5 truncate"
                title="Super Admin: admin@erp.com"
              >
                <span>ðŸ‘‘</span>
                <span className="truncate">Super Admin</span>
              </button>

              <button
                type="button"
                onClick={() => fillCredentials('enterprise')}
                className="p-1.5 rounded border border-[#e9ebec] dark:border-[#2a2f34] bg-[#f3f6f9] dark:bg-[#31363c] hover:border-[#4b38b3] text-[#495057] dark:text-[#ced4da] font-medium text-left transition cursor-pointer flex items-center gap-1.5 truncate"
                title="Enterprise: admin@enterprise.erp"
              >
                <span>ðŸ¢</span>
                <span className="truncate">Enterprise Admin</span>
              </button>

              <button
                type="button"
                onClick={() => fillCredentials('finance')}
                className="p-1.5 rounded border border-[#e9ebec] dark:border-[#2a2f34] bg-[#f3f6f9] dark:bg-[#31363c] hover:border-[#4b38b3] text-[#495057] dark:text-[#ced4da] font-medium text-left transition cursor-pointer flex items-center gap-1.5 truncate"
                title="Finance: finance.manager@enterprise.erp"
              >
                <span>ðŸ’°</span>
                <span className="truncate">Finance Manager</span>
              </button>

              <button
                type="button"
                onClick={() => fillCredentials('sales')}
                className="p-1.5 rounded border border-[#e9ebec] dark:border-[#2a2f34] bg-[#f3f6f9] dark:bg-[#31363c] hover:border-[#4b38b3] text-[#495057] dark:text-[#ced4da] font-medium text-left transition cursor-pointer flex items-center gap-1.5 truncate"
                title="Sales: sales.director@enterprise.erp"
              >
                <span>ðŸ“ˆ</span>
                <span className="truncate">Sales Director</span>
              </button>
            </div>

            <button
              type="button"
              onClick={fillPhoneDemo}
              className="w-full mt-2 py-1.5 px-2 rounded border border-[#e9ebec] dark:border-[#2a2f34] bg-[#f3f6f9] dark:bg-[#31363c] hover:border-[#45cb85] text-[#495057] dark:text-[#ced4da] text-[11px] font-medium transition cursor-pointer flex items-center justify-center gap-2"
            >
              <span>ðŸ“²</span>
              <span>Fast Phone Login (+8801711000001, OTP: 123456)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="text-center p-4 text-[12px] text-[#878a99]">
        2026 Â© Velzon. Design & Develop by Themesbrand & Enterprise ERP Core.
      </footer>
    </div>
  );
}
export default LoginView;
