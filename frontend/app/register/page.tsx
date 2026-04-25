'use client';

import { useState } from 'react';
import axios from 'axios';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function RegisterPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await axios.post('http://127.0.0.1:8000/api/auth/register/', {
        username,
        password,
        email,
      });

      // After successful registration, redirect to login
      router.push('/login');
    } catch (err: any) {
      setError(err.response?.data || { detail: 'Something went wrong. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  const getErrorMessage = (field: string) => {
    if (error && error[field]) {
      return Array.isArray(error[field]) ? error[field][0] : error[field];
    }
    return null;
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-50 px-4">
      <div className="w-full max-w-md bg-white p-8 rounded-2xl shadow-xl border border-zinc-100">
        <h1 className="text-3xl font-bold text-zinc-900 mb-2">Create an account</h1>
        <p className="text-zinc-500 mb-8">Join the community and share your story</p>

        {error?.detail && (
          <div className="mb-6 p-4 bg-red-50 border border-red-100 text-red-600 rounded-lg text-sm">
            {error.detail}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Username</label>
            <input
              type="text"
              required
              className={`w-full px-4 py-3 rounded-lg border focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all ${
                getErrorMessage('username') ? 'border-red-500' : 'border-zinc-200'
              }`}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
            {getErrorMessage('username') && (
              <p className="mt-1 text-xs text-red-500">{getErrorMessage('username')}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Email (Optional)</label>
            <input
              type="email"
              className="w-full px-4 py-3 rounded-lg border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Password</label>
            <input
              type="password"
              required
              className={`w-full px-4 py-3 rounded-lg border focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all ${
                getErrorMessage('password') ? 'border-red-500' : 'border-zinc-200'
              }`}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {getErrorMessage('password') && (
              <p className="mt-1 text-xs text-red-500">{getErrorMessage('password')}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-zinc-900 text-white py-3 rounded-lg font-semibold hover:bg-zinc-800 focus:outline-none focus:ring-4 focus:ring-zinc-200 transition-all disabled:opacity-50"
          >
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-8 text-center text-zinc-500 text-sm">
          Already have an account?{' '}
          <Link href="/login" className="text-indigo-600 font-semibold hover:underline">
            Sign in here
          </Link>
        </p>
      </div>
    </div>
  );
}
