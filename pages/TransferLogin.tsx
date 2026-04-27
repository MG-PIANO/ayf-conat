import React, { useState } from 'react';

const TransferLogin: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      // Mock login for now or use real auth later. Since it's UI mocking mostly:
      if (email === 'admin@wortispay.com' && password === 'admin') {
        localStorage.setItem('transfer_admin', JSON.stringify({ email, role: 'admin' }));
        window.location.hash = '#transfer-dashboard';
        window.location.reload();
      } else {
        setError('Identifiants incorrects (Essayez admin@wortispay.com / admin)');
      }
    } catch (err: any) {
      setError(err.message || 'Une erreur est survenue');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8 flex justify-center flex-col items-center">
          <div className="w-16 h-16 bg-[#0f52ba] rounded-2xl flex items-center justify-center mb-4 shadow-lg">
            <span className="text-white text-3xl font-black">W</span>
          </div>
          <h2 className="text-3xl font-black text-slate-900">WortisPay Admin</h2>
          <p className="text-slate-500 mt-2">Connectez-vous pour accéder au dashboard des transferts</p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl border border-slate-100 p-8">
          {error && (
            <div className="mb-6 p-4 bg-red-50 text-red-600 rounded-xl text-sm font-medium border border-red-100">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">
                Adresse email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-900 focus:ring-2 focus:ring-[#0f52ba] focus:border-transparent outline-none transition-all"
                placeholder="admin@wortispay.com"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">
                Mot de passe
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-900 focus:ring-2 focus:ring-[#0f52ba] focus:border-transparent outline-none transition-all"
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-[#0f52ba] hover:bg-[#0a3d8c] text-white font-bold py-3 px-4 rounded-xl transition-all shadow-md mt-4 flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Connexion...
                </>
              ) : (
                'Se connecter'
              )}
            </button>
          </form>
        </div>
        
        <div className="text-center mt-8">
          <button 
             onClick={() => { window.location.hash = ''; window.location.reload(); }}
             className="text-slate-400 hover:text-slate-600 font-medium"
          >
             &larr; Retour au site
          </button>
        </div>
      </div>
    </div>
  );
};

export default TransferLogin;
