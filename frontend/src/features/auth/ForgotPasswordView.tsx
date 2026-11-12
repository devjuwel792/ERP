import { useState } from 'react';
import { NavLink } from 'react-router-dom';

export function ForgotPasswordView() {
  const [email, setEmail] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (email) {
      setIsSubmitted(true);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-950 to-indigo-950 p-4">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200/80 dark:border-slate-800 p-8 text-center animate-in fade-in zoom-in-95 duration-200">
        <div className="w-12 h-12 rounded-2xl bg-blue-500/10 text-blue-600 flex items-center justify-center text-2xl mx-auto mb-4 border border-blue-500/20">
          🔑
        </div>
        <h2 className="text-xl font-black text-slate-900 dark:text-white">
          Reset Your Password
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
          Enter your registered enterprise email address to receive password reset instructions.
        </p>

        {isSubmitted ? (
          <div className="mt-6 p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs text-left space-y-2">
            <div className="font-bold">✓ Reset Link Dispatched!</div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              If an enterprise account exists for <strong>{email}</strong>, a cryptographically signed one-time reset link has been dispatched.
            </p>
            <div className="pt-2 text-center">
              <NavLink to="/login" className="text-emerald-600 font-bold hover:underline">
                Return to Login
              </NavLink>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4 text-xs text-left">
            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Enterprise Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="user@enterprise.erp"
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:outline-none text-slate-900 dark:text-white transition"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition cursor-pointer text-center"
            >
              Send Password Reset Link →
            </button>

            <div className="text-center pt-2">
              <NavLink to="/login" className="text-slate-500 hover:text-slate-800 dark:hover:text-white text-[11px]">
                ← Back to Sign In
              </NavLink>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

