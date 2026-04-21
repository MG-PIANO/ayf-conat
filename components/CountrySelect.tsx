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

  return (
    <div className="relative">
      {/* Champ de recherche */}
      <input
        type="text"
        placeholder={placeholder || (language === 'fr' 
          ? (required ? 'Rechercher un pays...' : 'Sélectionner un pays...')
          : (required ? 'Search a country...' : 'Select a country...'))}
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        className="w-full bg-slate-900 border border-white/10 rounded-xl p-4 text-white focus:ring-2 focus:ring-blue-600 outline-none mb-2"
        disabled={disabled}
      />
      
      {/* Sélecteur de pays */}
      <select
        name={name}
        value={value}
        onChange={onChange}
        required={required}
        disabled={disabled}
        className={`w-full bg-slate-900 border border-white/10 rounded-xl p-4 text-white focus:ring-2 focus:ring-blue-600 outline-none ${className}`}
        size={5}
      >
        <option value="">
          {language === 'fr' 
            ? (required ? 'Sélectionnez un pays...' : 'Aucun pays sélectionné')
            : (required ? 'Select a country...' : 'No country selected')}
        </option>
        {filteredCountries.map(country => (
          <option key={country.id} value={country.id} className="py-2">
            {country.name}
          </option>
        ))}
      </select>
      
      {/* Indicateur de nombre de résultats */}
      {searchTerm && (
        <p className="mt-2 text-xs text-slate-400">
          {language === 'fr' 
            ? `${filteredCountries.length} pays trouvé(s)`
            : `${filteredCountries.length} country(ies) found`}
        </p>
      )}
    </div>
  );
};

export default CountrySelect;