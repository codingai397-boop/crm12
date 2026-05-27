import React, { useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { Lock } from 'lucide-react';

export default function Login() {
  const { login } = useAppContext();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      await login(email, password);
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] flex items-center justify-center p-4">
      <div className="bauhaus-card w-full max-w-md p-8 md:p-12 border-8 relative overflow-hidden bg-white z-10">
        {isLoading && (
          <div className="absolute inset-0 bg-white/95 z-50 flex flex-col items-center justify-center">
            <Lock className="w-16 h-16 mb-6 text-[#1D3557] animate-bounce" />
            <div className="w-16 h-16 animate-bauhaus mb-4"></div>
            <p className="heavy-text uppercase tracking-[0.2em] animate-pulse">
              Verifying Security Details
            </p>
          </div>
        )}
        <div className="mb-10 text-center">
          <div className="w-20 h-20 bg-white mx-auto mb-4 flex items-center justify-center border-4 border-black relative overflow-hidden">
             <Lock className="w-10 h-10 text-black" />
          </div>
          <h1 className="text-3xl heavy-text uppercase leading-none">
            Secure Gateway<br/><span className="text-xs tracking-[0.3em] font-light">AUTHORIZED ACCESS ONLY</span>
          </h1>
        </div>

        {error && (
          <div className="bg-[#FFB703] p-3 mb-6 font-semibold text-sm border-4 border-black text-center">
            ERROR: {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block heavy-text uppercase mb-2 text-xs tracking-widest">Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 border-4 border-black font-semibold text-sm outline-none tracking-wide text-black focus:bg-orange-50/20"
              placeholder="ulfathai003@gmail.com"
              required
            />
          </div>

          <div>
            <label className="block heavy-text uppercase mb-2 text-xs tracking-widest">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 border-4 border-black font-semibold text-sm outline-none tracking-wide text-black focus:bg-orange-50/20"
              placeholder="••••••••"
              required
            />
          </div>

          <button type="submit" className="w-full py-4 text-center bg-[#1D3557] text-white bauhaus-button hover:bg-[#E63946] text-lg mt-4 shadow-[8px_8px_0_0_#000]">
            Enter Dashboard
          </button>
        </form>
      </div>
    </div>
  );
}
