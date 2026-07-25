// components/CountrySelect.tsx
import React, { useState, useMemo } from 'react';
import { useLanguage } from '../contexts/LanguageContext';

interface CountrySelectProps {
  name: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  required?: boolean;
  className?: string;
  placeholder?: string;
  disabled?: boolean;
}

export const COUNTRY_DATA = [
  // --- AFRIQUE (54 pays) ---
  { en: 'Algeria', fr: 'Algérie' },
  { en: 'Angola', fr: 'Angola' },
  { en: 'Benin', fr: 'Bénin' },
  { en: 'Botswana', fr: 'Botswana' },
  { en: 'Burkina Faso', fr: 'Burkina Faso' },
  { en: 'Burundi', fr: 'Burundi' },
  { en: 'Cabo Verde', fr: 'Cabo Verde' },
  { en: 'Cameroon', fr: 'Cameroun' },
  { en: 'Central African Republic', fr: 'République Centrafricaine' },
  { en: 'Chad', fr: 'Tchad' },
  { en: 'Comoros', fr: 'Comores' },
  { en: 'Congo (Republic of the Congo)', fr: 'Congo (Brazzaville)' },
  { en: 'Democratic Republic of the Congo (DRC)', fr: 'République Démocratique du Congo (RDC)' },
  { en: 'Côte d\'Ivoire', fr: 'Côte d\'Ivoire' },
  { en: 'Djibouti', fr: 'Djibouti' },
  { en: 'Egypt', fr: 'Égypte' },
  { en: 'Equatorial Guinea', fr: 'Guinée Équatoriale' },
  { en: 'Eritrea', fr: 'Érythrée' },
  { en: 'Eswatini', fr: 'Eswatini' },
  { en: 'Ethiopia', fr: 'Éthiopie' },
  { en: 'Gabon', fr: 'Gabon' },
  { en: 'Gambia', fr: 'Gambie' },
  { en: 'Ghana', fr: 'Ghana' },
  { en: 'Guinea', fr: 'Guinée' },
  { en: 'Guinea-Bissau', fr: 'Guinée-Bissau' },
  { en: 'Kenya', fr: 'Kenya' },
  { en: 'Lesotho', fr: 'Lesotho' },
  { en: 'Liberia', fr: 'Libéria' },
  { en: 'Libya', fr: 'Libye' },
  { en: 'Madagascar', fr: 'Madagascar' },
  { en: 'Malawi', fr: 'Malawi' },
  { en: 'Mali', fr: 'Mali' },
  { en: 'Mauritania', fr: 'Mauritanie' },
  { en: 'Mauritius', fr: 'Maurice' },
  { en: 'Morocco', fr: 'Maroc' },
  { en: 'Mozambique', fr: 'Mozambique' },
  { en: 'Namibia', fr: 'Namibie' },
  { en: 'Niger', fr: 'Niger' },
  { en: 'Nigeria', fr: 'Nigéria' },
  { en: 'Rwanda', fr: 'Rwanda' },
  { en: 'Sao Tome and Principe', fr: 'Sao Tomé-et-Principe' },
  { en: 'Senegal', fr: 'Sénégal' },
  { en: 'Seychelles', fr: 'Seychelles' },
  { en: 'Sierra Leone', fr: 'Sierra Leone' },
  { en: 'Somalia', fr: 'Somalie' },
  { en: 'South Africa', fr: 'Afrique du Sud' },
  { en: 'South Sudan', fr: 'Soudan du Sud' },
  { en: 'Sudan', fr: 'Soudan' },
  { en: 'Tanzania', fr: 'Tanzanie' },
  { en: 'Togo', fr: 'Togo' },
  { en: 'Tunisia', fr: 'Tunisie' },
  { en: 'Uganda', fr: 'Ouganda' },
  { en: 'Zambia', fr: 'Zambie' },
  { en: 'Zimbabwe', fr: 'Zimbabwe' },

  // --- EUROPE ---
  { en: 'Albania', fr: 'Albanie' },
  { en: 'Andorra', fr: 'Andorre' },
  { en: 'Austria', fr: 'Autriche' },
  { en: 'Belarus', fr: 'Biélorussie' },
  { en: 'Belgium', fr: 'Belgique' },
  { en: 'Bosnia and Herzegovina', fr: 'Bosnie-Herzégovine' },
  { en: 'Bulgaria', fr: 'Bulgarie' },
  { en: 'Croatia', fr: 'Croatie' },
  { en: 'Cyprus', fr: 'Chypre' },
  { en: 'Czech Republic', fr: 'République Tchèque' },
  { en: 'Denmark', fr: 'Danemark' },
  { en: 'Estonia', fr: 'Estonie' },
  { en: 'Finland', fr: 'Finlande' },
  { en: 'France', fr: 'France' },
  { en: 'Germany', fr: 'Allemagne' },
  { en: 'Greece', fr: 'Grèce' },
  { en: 'Hungary', fr: 'Hongrie' },
  { en: 'Iceland', fr: 'Islande' },
  { en: 'Ireland', fr: 'Irlande' },
  { en: 'Italy', fr: 'Italie' },
  { en: 'Kosovo', fr: 'Kosovo' },
  { en: 'Latvia', fr: 'Lettonie' },
  { en: 'Liechtenstein', fr: 'Liechtenstein' },
  { en: 'Lithuania', fr: 'Lituanie' },
  { en: 'Luxembourg', fr: 'Luxembourg' },
  { en: 'Malta', fr: 'Malte' },
  { en: 'Moldova', fr: 'Moldavie' },
  { en: 'Monaco', fr: 'Monaco' },
  { en: 'Montenegro', fr: 'Monténégro' },
  { en: 'Netherlands', fr: 'Pays-Bas' },
  { en: 'North Macedonia', fr: 'Macédoine du Nord' },
  { en: 'Norway', fr: 'Norvège' },
  { en: 'Poland', fr: 'Pologne' },
  { en: 'Portugal', fr: 'Portugal' },
  { en: 'Romania', fr: 'Roumanie' },
  { en: 'Russia', fr: 'Russie' },
  { en: 'San Marino', fr: 'Saint-Marin' },
  { en: 'Serbia', fr: 'Serbie' },
  { en: 'Slovakia', fr: 'Slovaquie' },
  { en: 'Slovenia', fr: 'Slovénie' },
  { en: 'Spain', fr: 'Espagne' },
  { en: 'Sweden', fr: 'Suède' },
  { en: 'Switzerland', fr: 'Suisse' },
  { en: 'Ukraine', fr: 'Ukraine' },
  { en: 'United Kingdom', fr: 'Royaume-Uni' },
  { en: 'Vatican City', fr: 'Vatican' },

  // --- AMÉRIQUES ---
  { en: 'Antigua and Barbuda', fr: 'Antigua-et-Barbuda' },
  { en: 'Argentina', fr: 'Argentine' },
  { en: 'Bahamas', fr: 'Bahamas' },
  { en: 'Barbados', fr: 'Barbade' },
  { en: 'Belize', fr: 'Belize' },
  { en: 'Bolivia', fr: 'Bolivie' },
  { en: 'Brazil', fr: 'Brésil' },
  { en: 'Canada', fr: 'Canada' },
  { en: 'Chile', fr: 'Chili' },
  { en: 'Colombia', fr: 'Colombie' },
  { en: 'Costa Rica', fr: 'Costa Rica' },
  { en: 'Cuba', fr: 'Cuba' },
  { en: 'Dominica', fr: 'Dominique' },
  { en: 'Dominican Republic', fr: 'République Dominicaine' },
  { en: 'Ecuador', fr: 'Équateur' },
  { en: 'El Salvador', fr: 'El Salvador' },
  { en: 'Grenada', fr: 'Grenade' },
  { en: 'Guatemala', fr: 'Guatemala' },
  { en: 'Guyana', fr: 'Guyana' },
  { en: 'Haiti', fr: 'Haïti' },
  { en: 'Honduras', fr: 'Honduras' },
  { en: 'Jamaica', fr: 'Jamaïque' },
  { en: 'Mexico', fr: 'Mexique' },
  { en: 'Nicaragua', fr: 'Nicaragua' },
  { en: 'Panama', fr: 'Panama' },
  { en: 'Paraguay', fr: 'Paraguay' },
  { en: 'Peru', fr: 'Pérou' },
  { en: 'Saint Kitts and Nevis', fr: 'Saint-Kitts-et-Nevis' },
  { en: 'Saint Lucia', fr: 'Sainte-Lucie' },
  { en: 'Saint Vincent and the Grenadines', fr: 'Saint-Vincent-et-les Grenadines' },
  { en: 'Suriname', fr: 'Suriname' },
  { en: 'Trinidad and Tobago', fr: 'Trinité-et-Tobago' },
  { en: 'United States', fr: 'États-Unis' },
  { en: 'Uruguay', fr: 'Uruguay' },
  { en: 'Venezuela', fr: 'Venezuela' },

  // --- ASIE ---
  { en: 'Afghanistan', fr: 'Afghanistan' },
  { en: 'Armenia', fr: 'Arménie' },
  { en: 'Azerbaijan', fr: 'Azerbaïdjan' },
  { en: 'Bahrain', fr: 'Bahreïn' },
  { en: 'Bangladesh', fr: 'Bangladesh' },
  { en: 'Bhutan', fr: 'Bhoutan' },
  { en: 'Brunei', fr: 'Brunei' },
  { en: 'Cambodia', fr: 'Cambodge' },
  { en: 'China', fr: 'Chine' },
  { en: 'Georgia', fr: 'Géorgie' },
  { en: 'India', fr: 'Inde' },
  { en: 'Indonesia', fr: 'Indonésie' },
  { en: 'Iran', fr: 'Iran' },
  { en: 'Iraq', fr: 'Irak' },
  { en: 'Israel', fr: 'Israël' },
  { en: 'Japan', fr: 'Japon' },
  { en: 'Jordan', fr: 'Jordanie' },
  { en: 'Kazakhstan', fr: 'Kazakhstan' },
  { en: 'Korea, North', fr: 'Corée du Nord' },
  { en: 'Korea, South', fr: 'Corée du Sud' },
  { en: 'Kuwait', fr: 'Koweït' },
  { en: 'Kyrgyzstan', fr: 'Kirghizistan' },
  { en: 'Laos', fr: 'Laos' },
  { en: 'Lebanon', fr: 'Liban' },
  { en: 'Malaysia', fr: 'Malaisie' },
  { en: 'Maldives', fr: 'Maldives' },
  { en: 'Mongolia', fr: 'Mongolie' },
  { en: 'Myanmar', fr: 'Myanmar' },
  { en: 'Nepal', fr: 'Népal' },
  { en: 'Oman', fr: 'Oman' },
  { en: 'Pakistan', fr: 'Pakistan' },
  { en: 'Palestine', fr: 'Palestine' },
  { en: 'Philippines', fr: 'Philippines' },
  { en: 'Qatar', fr: 'Qatar' },
  { en: 'Saudi Arabia', fr: 'Arabie Saoudite' },
  { en: 'Singapore', fr: 'Singapour' },
  { en: 'Sri Lanka', fr: 'Sri Lanka' },
  { en: 'Syria', fr: 'Syrie' },
  { en: 'Taiwan', fr: 'Taïwan' },
  { en: 'Tajikistan', fr: 'Tadjikistan' },
  { en: 'Thailand', fr: 'Thaïlande' },
  { en: 'Timor-Leste', fr: 'Timor oriental' },
  { en: 'Turkey', fr: 'Turquie' },
  { en: 'Turkmenistan', fr: 'Turkménistan' },
  { en: 'United Arab Emirates', fr: 'Émirats Arabes Unis' },
  { en: 'Uzbekistan', fr: 'Ouzbékistan' },
  { en: 'Vietnam', fr: 'Vietnam' },
  { en: 'Yemen', fr: 'Yémen' },

  // --- OCÉANIE ---
  { en: 'Australia', fr: 'Australie' },
  { en: 'Fiji', fr: 'Fidji' },
  { en: 'Kiribati', fr: 'Kiribati' },
  { en: 'Marshall Islands', fr: 'Îles Marshall' },
  { en: 'Micronesia', fr: 'Micronésie' },
  { en: 'Nauru', fr: 'Nauru' },
  { en: 'New Zealand', fr: 'Nouvelle-Zélande' },
  { en: 'Palau', fr: 'Palaos' },
  { en: 'Papua New Guinea', fr: 'Papouasie-Nouvelle-Guinée' },
  { en: 'Samoa', fr: 'Samoa' },
  { en: 'Solomon Islands', fr: 'Îles Salomon' },
  { en: 'Tonga', fr: 'Tonga' },
  { en: 'Tuvalu', fr: 'Tuvalu' },
  { en: 'Vanuatu', fr: 'Vanuatu' }
];

const CountrySelect: React.FC<CountrySelectProps> = ({
  name,
  value,
  onChange,
  required = false,
  className = '',
  placeholder,
  disabled = false
}) => {
  const { language } = useLanguage();
  const [searchTerm, setSearchTerm] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = React.useRef<HTMLDivElement>(null);
  
  // Obtenir le nom traduit et trier
  const allCountriesSorted = useMemo(() => {
    return COUNTRY_DATA.map(c => ({
      id: c.en, // on garde l'id en anglais pour la valeur de la DB
      name: language === 'fr' ? c.fr : c.en
    })).sort((a, b) => a.name.localeCompare(b.name, language));
  }, [language]);

  // Filtrer les pays basés sur la recherche
  const filteredCountries = useMemo(() => {
    if (!searchTerm) return allCountriesSorted;
    return allCountriesSorted.filter(country => 
      country.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [searchTerm, allCountriesSorted]);

  const selectedCountryName = useMemo(() => {
    if (!value) return '';
    const country = allCountriesSorted.find(c => c.id === value);
    return country ? country.name : value;
  }, [value, allCountriesSorted]);

  // Fermer le dropdown quand on clique en dehors
  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Trigger du Dropdown */}
      <div
        onClick={() => !disabled && setIsOpen(!isOpen)}
        className={`w-full bg-slate-900 border border-white/10 rounded-xl p-4 text-white flex justify-between items-center cursor-pointer transition-colors ${disabled ? 'opacity-50 cursor-not-allowed' : 'hover:border-white/30 focus:ring-2 focus:ring-blue-600'} ${className}`}
        tabIndex={disabled ? -1 : 0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            if (!disabled) setIsOpen(!isOpen);
          }
        }}
      >
        <span className={!value ? 'text-slate-400' : ''}>
          {value 
            ? selectedCountryName 
            : placeholder || (language === 'fr' ? 'Cliquez ici pour la liste des pays...' : 'Click here for the country list...')}
        </span>
        <svg className={`w-5 h-5 transition-transform ${isOpen ? 'rotate-180' : ''} text-slate-400`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </div>

      {/* Select caché pour la soumission du formulaire et validation HTML5 (required) */}
      <select
        name={name}
        value={value}
        onChange={onChange}
        required={required}
        disabled={disabled}
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
      >
        <option value=""></option>
        {allCountriesSorted.map(country => (
          <option key={country.id} value={country.id}>{country.name}</option>
        ))}
      </select>

      {/* Dropdown Panel */}
      {isOpen && (
        <div className="absolute z-50 w-full mt-2 bg-slate-900 border border-white/10 rounded-xl shadow-2xl flex flex-col overflow-hidden ring-1 ring-black ring-opacity-5">
          {/* Champ de recherche */}
          <div className="p-3 border-b border-white/10 bg-slate-800/50">
            <div className="relative">
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                autoFocus
                placeholder={language === 'fr' ? 'Rechercher un pays...' : 'Search a country...'}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-slate-900/50 border border-white/10 rounded-lg pl-9 pr-4 py-2.5 text-white placeholder-slate-400 focus:ring-2 focus:ring-blue-600 outline-none transition-all"
                onClick={(e) => e.stopPropagation()}
              />
            </div>
          </div>
          
          {/* Liste des pays */}
          <div className="overflow-y-auto max-h-60 p-2 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
            {filteredCountries.length > 0 ? (
              filteredCountries.map(country => (
                <div
                  key={country.id}
                  onClick={() => {
                    // Simuler l'événement onChange
                    onChange({
                      target: { name, value: country.id }
                    } as React.ChangeEvent<HTMLSelectElement>);
                    setSearchTerm('');
                    setIsOpen(false);
                  }}
                  className={`px-4 py-3 rounded-lg cursor-pointer transition-colors flex items-center justify-between group ${
                    value === country.id 
                      ? 'bg-blue-600/20 text-blue-400 font-medium' 
                      : 'text-slate-200 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <span>{country.name}</span>
                  {value === country.id && (
                    <svg className="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </div>
              ))
            ) : (
              <div className="p-4 text-slate-400 text-center text-sm">
                {language === 'fr' ? 'Aucun pays trouvé' : 'No country found'}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CountrySelect;