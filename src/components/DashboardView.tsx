import React, { useMemo } from 'react';
import { 
  User, 
  Users, 
  DollarSign, 
  Church, 
  Plus, 
  ArrowUpRight, 
  TrendingUp,
  CreditCard,
  FileText
} from 'lucide-react';
import { motion, Variants } from 'framer-motion';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  Tooltip, 
  PieChart, 
  Pie, 
  Cell 
} from 'recharts';
import { Fidele, Offrande, Groupe, SainteCene } from '../types';

interface DashboardViewProps {
  fideles: Fidele[];
  offrandes: Offrande[];
  groupes: Groupe[];
  sainteCene: SainteCene[];
  setActiveTab: (tab: string) => void;
  openAddFideleModal: () => void;
}

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08
    }
  }
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 15 },
  visible: { 
    opacity: 1, 
    y: 0,
    transition: { type: 'spring', stiffness: 300, damping: 24 }
  }
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  fideles,
  offrandes,
  groupes,
  sainteCene,
  setActiveTab,
  openAddFideleModal,
}) => {
  const totalFideles = fideles.length;
  const totalGroupes = groupes.length;
  const totalOffrandesAmount = offrandes.reduce((acc, o) => acc + o.montant, 0);
  const totalCommuniants = sainteCene.reduce((acc, sc) => acc + sc.participants.length, 0);

  // Recharts: offerings over past 6 months
  const offeringsHistoryData = useMemo(() => {
    const monthsData: { [key: string]: number } = {};
    const now = new Date();
    
    for (let i = 5; i >= 0; i--) {
      const month = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = month.toLocaleDateString("fr-FR", { month: "short", year: "2-digit" });
      monthsData[key] = 0;
    }

    offrandes.forEach(o => {
      const oDate = new Date(o.date);
      const key = oDate.toLocaleDateString("fr-FR", { month: "short", year: "2-digit" });
      if (key in monthsData) {
        monthsData[key] += o.montant;
      }
    });

    return Object.keys(monthsData).map(k => ({
      name: k,
      "Montant (FCFA)": monthsData[k]
    }));
  }, [offrandes]);

  // Recharts: distribution of offerings by type
  const offeringsTypeData = useMemo(() => {
    const sums: { [key: string]: number } = {
      travaux: 0,
      recoltes: 0,
      saintecene: 0,
      dime: 0,
      don: 0
    };

    offrandes.forEach(o => {
      if (o.type in sums) {
        sums[o.type] += o.montant;
      } else {
        sums.travaux += o.montant;
      }
    });

    const labels: { [key: string]: string } = {
      travaux: "Travaux de l'Église",
      recoltes: "Fête des récoltes",
      saintecene: "Sainte Cène",
      dime: "Dîmes",
      don: "Dons Spéciaux"
    };

    const COLORS: { [key: string]: string } = {
      travaux: "#3b6e36",
      recoltes: "#d97706",
      saintecene: "#be123c",
      dime: "#0284c7",
      don: "#8b5cf6"
    };

    return Object.keys(sums)
      .filter(k => sums[k] > 0)
      .map(k => ({
        name: labels[k] || k,
        value: sums[k],
        color: COLORS[k] || "#3b6e36"
      }));
  }, [offrandes]);

  return (
    <motion.div 
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      
      {/* Header Banner */}
      <motion.div 
        variants={itemVariants}
          className="bg-gradient-to-r from-[#3b6e36] to-[#2b5227] dark:from-[#2d5a27] dark:to-[#1e4120] rounded-3xl p-6 text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border border-emerald-600/30 dark:border-emerald-500/20"
        >
        <div>
          <span className="text-xs font-bold uppercase tracking-wider bg-white/10 px-3 py-1 rounded-full text-emerald-100">
            Paroisse &bull; Tableau de Bord
          </span>
          <h2 className="text-2xl font-black mt-2 tracking-tight">Bienvenue sur Fidélité</h2>
          <p className="text-xs text-emerald-100 max-w-xl mt-1">
            Gestion centralisée des paroissiens, des groupes de prière, des offrandes et de la Sainte Cène.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={openAddFideleModal}
            className="bg-white dark:bg-slate-800 text-[#3b6e36] dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-slate-700 px-4 py-2.5 rounded-xl font-extrabold text-xs inline-flex items-center gap-2 shadow-md transition-all cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Nouveau Fidèle
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => setActiveTab('offrandes')}
            className="bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-900 dark:hover:bg-emerald-800 text-white px-4 py-2.5 rounded-xl font-bold text-xs inline-flex items-center gap-2 border border-emerald-600 dark:border-emerald-700 shadow-md transition-all cursor-pointer"
          >
            <CreditCard className="h-4 w-4" />
            Enregistrer Offrande
          </motion.button>
        </div>
      </motion.div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        
        {/* Total Paroissiens */}
        <motion.div 
          variants={itemVariants}
          whileHover={{ y: -4, transition: { duration: 0.2 } }}
          onClick={() => setActiveTab('fideles')}
          className="stat-card p-5 cursor-pointer hover:border-emerald-300 transition-all flex items-center justify-between group shadow-sm hover:shadow-md"
        >
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Total des Fidèles</span>
            <h3 className="text-2xl font-black text-slate-800 dark:text-slate-100 mt-1">{totalFideles}</h3>
            <span className="text-[11px] text-[#3b6e36] dark:text-emerald-400 font-semibold flex items-center gap-1 mt-1 group-hover:translate-x-1 transition-transform">
              Gérer la liste <ArrowUpRight className="h-3 w-3" />
            </span>
          </div>
          <div className="h-12 w-12 bg-emerald-50 dark:bg-emerald-900/30 text-[#3b6e36] dark:text-emerald-300 rounded-2xl flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
            <User className="h-6 w-6" />
          </div>
        </motion.div>

        {/* Total Groups */}
        <motion.div 
          variants={itemVariants}
          whileHover={{ y: -4, transition: { duration: 0.2 } }}
          onClick={() => setActiveTab('groupes')}
          className="stat-card p-5 cursor-pointer hover:border-amber-300 transition-all flex items-center justify-between group shadow-sm hover:shadow-md"
        >
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Groupes &amp; Mouvements</span>
            <h3 className="text-2xl font-black text-slate-800 dark:text-slate-100 mt-1">{totalGroupes}</h3>
            <span className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold flex items-center gap-1 mt-1 group-hover:translate-x-1 transition-transform">
              Voir les mouvements <ArrowUpRight className="h-3 w-3" />
            </span>
          </div>
          <div className="h-12 w-12 bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-300 rounded-2xl flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
            <Users className="h-6 w-6" />
          </div>
        </motion.div>

        {/* Total Offerings */}
        <motion.div 
          variants={itemVariants}
          whileHover={{ y: -4, transition: { duration: 0.2 } }}
          onClick={() => setActiveTab('offrandes')}
          className="stat-card p-5 cursor-pointer hover:border-sky-300 transition-all flex items-center justify-between group shadow-sm hover:shadow-md"
        >
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Total des Offrandes</span>
            <h3 className="text-2xl font-black text-slate-800 dark:text-slate-100 mt-1">{totalOffrandesAmount.toLocaleString()} FCFA</h3>
            <span className="text-[11px] text-sky-600 dark:text-sky-400 font-semibold flex items-center gap-1 mt-1 group-hover:translate-x-1 transition-transform">
              Historique des dons <ArrowUpRight className="h-3 w-3" />
            </span>
          </div>
          <div className="h-12 w-12 bg-sky-50 dark:bg-sky-900/30 text-sky-600 dark:text-sky-300 rounded-2xl flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
            <DollarSign className="h-6 w-6" />
          </div>
        </motion.div>

        {/* Sainte Cène Participation */}
        <motion.div 
          variants={itemVariants}
          whileHover={{ y: -4, transition: { duration: 0.2 } }}
          onClick={() => setActiveTab('sainte-cene')}
          className="stat-card p-5 cursor-pointer hover:border-rose-300 transition-all flex items-center justify-between group shadow-sm hover:shadow-md"
        >
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Communions Récents</span>
            <h3 className="text-2xl font-black text-slate-800 dark:text-slate-100 mt-1">{totalCommuniants}</h3>
            <span className="text-[11px] text-rose-600 dark:text-rose-400 font-semibold flex items-center gap-1 mt-1 group-hover:translate-x-1 transition-transform">
              Registres Sainte Cène <ArrowUpRight className="h-3 w-3" />
            </span>
          </div>
          <div className="h-12 w-12 bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-300 rounded-2xl flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
            <Church className="h-6 w-6" />
          </div>
        </motion.div>

      </div>

      {/* Main Charts & Financial Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Offerings Trend Line Chart */}
        <motion.div 
          variants={itemVariants}
          className="bg-white/90 dark:bg-slate-800/90 backdrop-blur-md p-6 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-700 lg:col-span-2 space-y-4"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-[#3b6e36] dark:text-emerald-400" />
              <h4 className="font-extrabold text-slate-800 dark:text-slate-100 text-base">Évolution Mensuelle des Recettes</h4>
            </div>
            <span className="text-xs font-bold text-[#3b6e36] dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-900/30 px-3 py-1 rounded-full border border-emerald-100 dark:border-emerald-800">
              Devise: FCFA
            </span>
          </div>
          <div className="h-72 w-full">
            {offeringsHistoryData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={offeringsHistoryData}>
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <Tooltip
                    formatter={(value) => [`${Number(value).toLocaleString()} FCFA`, "Montant"]}
                    contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', backgroundColor: 'rgba(255,255,255,0.95)' }}
                  />
                  <Line type="monotone" dataKey="Montant (FCFA)" stroke="#3b6e36" strokeWidth={3} activeDot={{ r: 8 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400 dark:text-slate-500 text-sm">Données financières insuffisantes</div>
            )}
          </div>
        </motion.div>

        {/* Offering Category Distribution */}
        <motion.div 
          variants={itemVariants}
          className="bg-white/90 dark:bg-slate-800/90 backdrop-blur-md p-6 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-700 space-y-4 flex flex-col justify-between"
        >
          <h4 className="font-extrabold text-slate-800 dark:text-slate-100 text-base flex items-center gap-2">
            <FileText className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            Répartition par Categorie
          </h4>
          
          {offeringsTypeData.length > 0 ? (
            <div className="space-y-4">
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={offeringsTypeData}
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={70}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {offeringsTypeData.map((item, idx) => (
                        <Cell key={`cell-${idx}`} fill={item.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => [`${Number(value).toLocaleString()} FCFA`, ""]} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                {offeringsTypeData.map((item, idx) => (
                  <motion.div 
                    key={`offering-type-cat-${item.name}-${idx}`} 
                    whileHover={{ x: 3 }}
                    className="flex justify-between items-center bg-slate-50 dark:bg-slate-700/50 p-2 rounded-lg border border-slate-100 dark:border-slate-600 transition-all"
                  >
                    <span className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                      <span className="font-semibold">{item.name}</span>
                    </span>
                    <strong className="text-slate-800 dark:text-slate-100">{item.value.toLocaleString()} FCFA</strong>
                  </motion.div>
                ))}
              </div>
            </div>
            ) : (
              <div className="h-48 flex items-center justify-center text-slate-400 dark:text-slate-500 text-sm">Aucune offrande enregistrée</div>
            )}
        </motion.div>

      </div>

      {/* Recent Activity Stream & Quick Paroissiens preview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Recent Offerings */}
        <motion.div 
          variants={itemVariants}
          className="bg-white/90 dark:bg-slate-800/90 backdrop-blur-md p-6 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-700 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
            <h4 className="font-bold text-slate-800 dark:text-slate-100 text-sm">Derniers Versements Enregistrés</h4>
            <motion.button 
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setActiveTab('offrandes')}
              className="text-xs font-bold text-[#3b6e36] dark:text-emerald-400 hover:underline cursor-pointer"
            >
              Voir tout
            </motion.button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-700">
            {offrandes.length > 0 ? (
              [...offrandes].reverse().slice(0, 4).map((o, idx) => {
                const f = fideles.find(fidel => fidel.id === o.fideleId);
                return (
                  <motion.div 
                    key={`dash-recent-offrande-${o.id}-${idx}`} 
                    className="py-3 px-2 rounded-xl flex items-center justify-between text-xs transition-colors hover:bg-slate-100/80 dark:hover:bg-slate-700/50"
                  >
                    <div>
                      <strong className="text-slate-800 dark:text-slate-100 block text-sm">
                        {f ? `${f.nom} ${f.prenom}` : "Fidèle anonyme"}
                      </strong>
                      <span className="text-slate-400 dark:text-slate-500 capitalize">
                        {o.type === 'travaux' ? "Travaux Église" : o.type === 'recoltes' ? "Fête Récoltes" : o.type === 'saintecene' ? "Sainte Cène" : "Dîme / Don"} &bull; {new Date(o.date).toLocaleDateString('fr-FR')}
                      </span>
                    </div>
                    <span className="font-extrabold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-900/30 px-2.5 py-1 rounded-lg border border-emerald-100 dark:border-emerald-800/60">
                      +{o.montant.toLocaleString()} FCFA
                    </span>
                  </motion.div>
                );
              })
            ) : (
              <p className="text-xs text-slate-400 dark:text-slate-500 py-4 text-center">Aucune offrande répertoriée</p>
            )}
          </div>
        </motion.div>

        {/* Recent Communion Sessions */}
        <motion.div 
          variants={itemVariants}
          className="bg-white/90 dark:bg-slate-800/90 backdrop-blur-md p-6 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-700 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
            <h4 className="font-bold text-slate-800 dark:text-slate-100 text-sm">Célébrations de la Sainte Cène</h4>
            <motion.button 
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setActiveTab('sainte-cene')}
              className="text-xs font-bold text-rose-700 dark:text-rose-400 hover:underline cursor-pointer"
            >
              Voir tout
            </motion.button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-700">
            {sainteCene.length > 0 ? (
              [...sainteCene].reverse().slice(0, 3).map((sc, idx) => (
                <motion.div 
                  key={`dash-recent-sc-${sc.id}-${idx}`} 
                  className="py-3 px-2 rounded-xl space-y-1 transition-colors hover:bg-slate-100/80 dark:hover:bg-slate-700/50"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800 dark:text-slate-100">
                      Du {new Date(sc.date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                    </span>
                    <span className="bg-rose-50 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300 font-bold px-2 py-0.5 rounded text-[10px]">
                      {sc.participants.length} participants
                    </span>
                  </div>
                  {sc.celebrant && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Célébrant: {sc.celebrant}</p>
                  )}
                </motion.div>
              ))
            ) : (
              <p className="text-xs text-slate-400 dark:text-slate-500 py-4 text-center">Aucune célébration répertoriée</p>
            )}
          </div>
        </motion.div>

      </div>

    </motion.div>
  );
};

