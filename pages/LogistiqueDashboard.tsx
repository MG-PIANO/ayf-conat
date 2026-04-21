import React, { useState, useEffect, useRef } from 'react';
import { API_URL } from '../constants';

interface Hotel {
  id: string;
  name: string;
  category: 'A' | 'B' | 'C' | 'D';
  stars: number;
  description: string;
  priceFCFA: number;
  priceUSD: number;
  image: string;
  website: string;
  recommended: boolean;
  actif: boolean;
}

export default function LogistiqueDashboard({ onNavigate }: { onNavigate: (hash?: string) => void }) {
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingHotel, setEditingHotel] = useState<Hotel | null>(null);
  
  // Form states
  const [formData, setFormData] = useState({
    name: '',
    category: 'C' as 'A'|'B'|'C'|'D',
    stars: 3,
    description: '',
    priceFCFA: 0,
    priceUSD: 0,
    website: '',
    recommended: false
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    // Check auth
    const token = localStorage.getItem('logistique_token');
    const adminStr = localStorage.getItem('logistique_admin');
    
    if (!token || !adminStr) {
      window.location.hash = '#logistique-admin';
      return;
    }
    
    fetchHotels();
  }, []);

  const fetchHotels = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/logistique/hotels.php`);
      const data = await res.json();
      if (data.success) {
        setHotels(data.data);
      }
    } catch (err) {
      console.error('Fetch hotels error:', err);
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('logistique_token');
    localStorage.removeItem('logistique_admin');
    window.location.hash = '#logistique-admin';
  };

  const handleOpenModal = (hotel: Hotel | null = null) => {
    setFormError('');
    if (hotel) {
      setEditingHotel(hotel);
      setFormData({
        name: hotel.name,
        category: hotel.category,
        stars: hotel.stars,
        description: hotel.description,
        priceFCFA: hotel.priceFCFA,
        priceUSD: hotel.priceUSD,
        website: hotel.website || '',
        recommended: hotel.recommended
      });
    } else {
      setEditingHotel(null);
      setFormData({
        name: '',
        category: 'C',
        stars: 3,
        description: '',
        priceFCFA: 0,
        priceUSD: 0,
        website: '',
        recommended: false
      });
    }
    setImageFile(null);
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!editingHotel && !imageFile) {
        setFormError("Vous devez sélectionner une image pour le nouvel hôtel.");
        return;
    }

    try {
      const data = new FormData();
      if (editingHotel) {
        data.append('action', 'update');
        data.append('id', editingHotel.id);
      }
      data.append('name', formData.name);
      data.append('category', formData.category);
      data.append('stars', formData.stars.toString());
      data.append('description', formData.description);
      data.append('priceFCFA', formData.priceFCFA.toString());
      data.append('priceUSD', formData.priceUSD.toString());
      data.append('website', formData.website);
      data.append('recommended', formData.recommended ? 'true' : 'false');
      
      if (imageFile) {
        data.append('image', imageFile);
      }

      const res = await fetch(`${API_URL}/logistique/hotels.php`, {
        method: 'POST',
        body: data // FormData ne nécessite pas de header Content-Type, fetch s'en charge
      });
      const result = await res.json();
      
      if (result.success) {
        setShowModal(false);
        fetchHotels(); // Rafraîchir la liste
      } else {
        setFormError(result.message || "Erreur lors de l'enregistrement");
      }
    } catch (err) {
      console.error(err);
      setFormError("Une erreur inattendue s'est produite lors de la connexion au serveur.");
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Êtes-vous sûr de vouloir supprimer L'Hôtel "${name}" ?`)) return;
    
    try {
      const res = await fetch(`${API_URL}/logistique/hotels.php`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
      const result = await res.json();
      if (result.success) {
        fetchHotels();
      } else {
        alert("Erreur lors de la suppression.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Header Admin Logistique */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-amber-100 text-amber-600 rounded-xl flex items-center justify-center">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-black text-slate-800 leading-tight">Admin Logistique</h1>
              <p className="text-sm text-slate-500 font-bold">Gestion des hébergements</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <button
              onClick={() => onNavigate('')}
              className="text-sm font-bold text-slate-500 hover:text-slate-800 transition-colors"
            >
              Voir le site
            </button>
            <button
              onClick={logout}
              className="bg-red-50 hover:bg-red-100 text-red-600 px-4 py-2 rounded-lg font-bold text-sm transition-colors"
            >
              Déconnexion
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-between items-center mb-8">
          <h2 className="text-2xl font-black text-slate-800">Liste des Hôtels</h2>
          <button
            onClick={() => handleOpenModal()}
            className="bg-amber-500 hover:bg-amber-600 text-white px-6 py-3 rounded-xl font-black shadow-lg shadow-amber-500/20 transition-all hover:scale-105 flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
            </svg>
            AJOUTER UN HÔTEL
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center p-20">
            <div className="w-12 h-12 border-4 border-amber-200 border-t-amber-500 rounded-full animate-spin"></div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {hotels.map(hotel => (
              <div key={hotel.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-xl transition-all group">
                <div className="h-48 bg-slate-100 relative">
                  <img src={hotel.image.startsWith('http') ? hotel.image : `/${hotel.image}`} alt={hotel.name} className="w-full h-full object-cover" />
                  <div className="absolute top-3 right-3 bg-white/90 backdrop-blur text-sm font-black text-slate-800 px-3 py-1 rounded-full shadow-lg">
                    Catégorie {hotel.category}
                  </div>
                  {hotel.recommended && (
                    <div className="absolute top-3 left-3 bg-amber-400 text-white text-[10px] uppercase font-black px-2 py-1 rounded-full shadow-lg">
                      Recommandé
                    </div>
                  )}
                </div>
                <div className="p-5">
                  <h3 className="font-bold text-lg text-slate-800 truncate mb-1" title={hotel.name}>{hotel.name}</h3>
                  <div className="flex items-center gap-1 mb-3">
                    {[...Array(hotel.stars)].map((_, i) => (
                      <svg key={i} className="w-4 h-4 text-amber-400 fill-current" viewBox="0 0 20 20">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                    ))}
                  </div>
                  <div className="flex justify-between items-center text-sm font-black text-slate-600 mb-4">
                    <span>{hotel.priceFCFA.toLocaleString()} FCFA</span>
                    <span>{hotel.priceUSD} $</span>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => handleOpenModal(hotel)} className="bg-slate-100 hover:bg-slate-200 text-slate-700 py-2 rounded-lg text-sm font-bold transition-colors">
                      Modifier
                    </button>
                    <button onClick={() => handleDelete(hotel.id, hotel.name)} className="bg-red-50 hover:bg-red-100 text-red-600 py-2 rounded-lg text-sm font-bold transition-colors">
                      Supprimer
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Modal Ajout/Modification */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-[2rem] w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="p-8">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-2xl font-black text-slate-800">
                  {editingHotel ? "Modifier l'hôtel" : "Ajouter un hôtel"}
                </h3>
                <button onClick={() => setShowModal(false)} className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-200">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </div>

              {formError && (
                <div className="mb-6 p-4 bg-red-50 text-red-600 rounded-xl font-bold text-sm">
                  {formError}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Nom */}
                  <div className="md:col-span-2">
                    <label className="block text-sm font-bold text-slate-700 mb-2">Nom de l'hôtel</label>
                    <input type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500" />
                  </div>

                  {/* Catégorie */}
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">Catégorie</label>
                    <select value={formData.category} onChange={e => setFormData({...formData, category: e.target.value as any})} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 font-bold">
                      <option value="A">Catégorie A (Super VIP)</option>
                      <option value="B">Catégorie B (Délégations Inter.)</option>
                      <option value="C">Catégorie C (Staff & Bénévoles)</option>
                      <option value="D">Catégorie D (Membres & Invités)</option>
                    </select>
                  </div>

                  {/* Etoiles */}
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">Étoiles (1 à 5)</label>
                    <input type="number" min="1" max="5" value={formData.stars} onChange={e => setFormData({...formData, stars: parseInt(e.target.value)})} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500" />
                  </div>

                  {/* Prix FCFA */}
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">Prix par nuit (FCFA)</label>
                    <input type="number" value={formData.priceFCFA} onChange={e => setFormData({...formData, priceFCFA: parseInt(e.target.value)})} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500" />
                  </div>

                  {/* Prix USD */}
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">Prix par nuit (USD)</label>
                    <input type="number" value={formData.priceUSD} onChange={e => setFormData({...formData, priceUSD: parseInt(e.target.value)})} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500" />
                  </div>

                  {/* Description */}
                  <div className="md:col-span-2">
                    <label className="block text-sm font-bold text-slate-700 mb-2">Courte Description</label>
                    <textarea value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 h-24 resize-none" ></textarea>
                  </div>

                  {/* Lient Site L'Hôtel */}
                  <div className="md:col-span-2">
                    <label className="block text-sm font-bold text-slate-700 mb-2">Lien du site Web de l'hôtel (Optionnel)</label>
                    <input type="url" placeholder="https://" value={formData.website} onChange={e => setFormData({...formData, website: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500" />
                  </div>

                  {/* Image */}
                  <div className="md:col-span-2">
                    <label className="block text-sm font-bold text-slate-700 mb-2">Photo de l'hôtel</label>
                    <div className="flex items-center gap-4">
                      {editingHotel && !imageFile && (
                        <img src={`/${editingHotel.image}`} alt="Current" className="w-20 h-20 rounded-lg object-cover border border-slate-200" />
                      )}
                      {imageFile && (
                         <div className="w-20 h-20 bg-green-100 text-green-600 rounded-lg flex items-center justify-center font-bold text-xs text-center p-2 border border-green-200">
                           Image sélectionnée
                         </div>
                      )}
                      <input 
                        type="file" 
                        accept="image/*" 
                        ref={fileInputRef}
                        onChange={(e) => {
                          if (e.target.files && e.target.files.length > 0) {
                            setImageFile(e.target.files[0]);
                          }
                        }}
                        className="w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-amber-50 file:text-amber-700 hover:file:bg-amber-100" 
                      />
                    </div>
                  </div>

                  {/* Recommandé */}
                  <div className="md:col-span-2 flex items-center gap-3">
                     <input type="checkbox" id="recommended" checked={formData.recommended} onChange={(e) => setFormData({...formData, recommended: e.target.checked})} className="w-5 h-5 text-amber-500 rounded focus:ring-amber-500" />
                     <label htmlFor="recommended" className="text-sm font-bold text-slate-700 cursor-pointer">
                        Mettre en évidence (Hôtel recommandé par le comité)
                     </label>
                  </div>
                </div>

                <div className="pt-6 border-t border-slate-100 flex justify-end gap-4">
                  <button type="button" onClick={() => setShowModal(false)} className="px-6 py-3 bg-slate-100 text-slate-700 font-bold rounded-xl hover:bg-slate-200 transition-colors">
                    Annuler
                  </button>
                  <button type="submit" className="px-8 py-3 bg-amber-500 text-white font-black rounded-xl shadow-lg shadow-amber-500/20 hover:bg-amber-600 hover:scale-105 transition-all">
                    Enregistrer l'hôtel
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
