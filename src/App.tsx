import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Users, 
  Calendar, 
  MapPin, 
  Trophy, 
  ChevronRight, 
  ArrowLeft, 
  Save, 
  Play, 
  CheckCircle2, 
  Clock,
  LayoutDashboard,
  Settings,
  Edit2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Tournament, Player, Match, Standing } from './types';

// --- Components ---

const TournamentCard = ({ tournament, onClick }: { tournament: Tournament, onClick: () => void, key?: any }) => (
  <motion.div 
    whileHover={{ scale: 1.02 }}
    whileTap={{ scale: 0.98 }}
    onClick={onClick}
    className="bg-white border border-zinc-200 rounded-xl p-5 cursor-pointer shadow-sm hover:shadow-md transition-all"
  >
    <div className="flex justify-between items-start mb-3">
      <h3 className="text-lg font-semibold text-zinc-900">{tournament.name}</h3>
      <Trophy className="w-5 h-5 text-amber-500" />
    </div>
    <div className="space-y-2 text-sm text-zinc-500">
      <div className="flex items-center gap-2">
        <Calendar className="w-4 h-4" />
        <span>{tournament.date || 'Chưa xác định'}</span>
      </div>
      <div className="flex items-center gap-2">
        <MapPin className="w-4 h-4" />
        <span>{tournament.location || 'Chưa xác định'}</span>
      </div>
    </div>
    <div className="mt-4 flex justify-end">
      <ChevronRight className="w-5 h-5 text-zinc-400" />
    </div>
  </motion.div>
);

const TournamentModal = ({ onClose, onSaved, initialData, mode = 'create' }: { 
  onClose: () => void, 
  onSaved: () => void, 
  initialData?: any,
  mode?: 'create' | 'edit'
}) => {
  const [formData, setFormData] = useState(initialData || { name: '', date: '', location: '', rules: '' });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = mode === 'create' ? '/api/tournaments' : `/api/tournaments/${initialData.id}`;
    const method = mode === 'create' ? 'POST' : 'PUT';
    
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData)
    });
    if (res.ok) {
      onSaved();
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl max-h-[90vh] overflow-y-auto"
      >
        <h2 className="text-xl font-bold mb-6">{mode === 'create' ? 'Tạo Giải Đấu Mới' : 'Chỉnh Sửa Giải Đấu'}</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Tên Giải Đấu</label>
            <input 
              required
              className="w-full px-4 py-2 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              placeholder="VD: Giải Pickleball Mùa Xuân 2024"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">Ngày Tổ Chức</label>
              <input 
                type="date"
                className="w-full px-4 py-2 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                value={formData.date}
                onChange={e => setFormData({ ...formData, date: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">Địa Điểm</label>
              <input 
                className="w-full px-4 py-2 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                value={formData.location}
                onChange={e => setFormData({ ...formData, location: e.target.value })}
                placeholder="Sân Pickleball..."
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Thể Lệ / Ghi Chú</label>
            <textarea 
              className="w-full px-4 py-2 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none h-24"
              value={formData.rules}
              onChange={e => setFormData({ ...formData, rules: e.target.value })}
              placeholder="Nhập thể lệ thi đấu..."
            />
          </div>
          <div className="flex gap-3 pt-4">
            <button 
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-zinc-300 rounded-lg hover:bg-zinc-50 transition-colors"
            >
              Hủy
            </button>
            <button 
              type="submit"
              className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-bold"
            >
              {mode === 'create' ? 'Tạo Giải' : 'Lưu Thay Đổi'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [tournamentData, setTournamentData] = useState<any>(null);
  const [standings, setStandings] = useState<Standing[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'info' | 'players' | 'matches' | 'standings'>('info');
  const [playerInput, setPlayerInput] = useState('');
  const [rounds, setRounds] = useState(1);
  const [isGenerating, setIsGenerating] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ text: string, type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    fetchTournaments();
  }, []);

  useEffect(() => {
    if (selectedId) {
      fetchTournamentDetail(selectedId);
      fetchStandings(selectedId);
    }
  }, [selectedId]);

  const fetchTournaments = async () => {
    const res = await fetch('/api/tournaments');
    const data = await res.json();
    setTournaments(data);
  };

  const fetchTournamentDetail = async (id: number) => {
    const res = await fetch(`/api/tournaments/${id}`);
    const data = await res.json();
    setTournamentData(data);
  };

  const fetchStandings = async (id: number) => {
    const res = await fetch(`/api/tournaments/${id}/standings`);
    const data = await res.json();
    setStandings(data);
  };

  const handleAddPlayers = async () => {
    if (!playerInput.trim()) return;
    const names = playerInput.split(',').map(n => n.trim()).filter(n => n);
    const res = await fetch(`/api/tournaments/${selectedId}/players`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ names })
    });
    if (res.ok) {
      setPlayerInput('');
      fetchTournamentDetail(selectedId!);
    }
  };

  const handleGenerateSchedule = async () => {
    if (!selectedId || isGenerating) return;
    
    setIsGenerating(true);
    try {
      const res = await fetch(`/api/tournaments/${selectedId}/schedule`, { 
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rounds: Number(rounds) })
      });
      
      if (res.ok) {
        await fetchTournamentDetail(selectedId);
        setStatusMsg({ text: 'Tạo lịch thi đấu thành công!', type: 'success' });
        setTimeout(() => setStatusMsg(null), 3000);
        setActiveTab('matches');
      } else {
        const error = await res.json();
        setStatusMsg({ text: error.error || 'Có lỗi xảy ra khi tạo lịch', type: 'error' });
        setTimeout(() => setStatusMsg(null), 5000);
      }
    } catch (err) {
      setStatusMsg({ text: 'Không thể kết nối đến máy chủ', type: 'error' });
      setTimeout(() => setStatusMsg(null), 5000);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleUpdateScore = async (matchId: number, score1: number, score2: number) => {
    const res = await fetch(`/api/matches/${matchId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ score1, score2, status: 1 })
    });
    if (res.ok) {
      fetchTournamentDetail(selectedId!);
      fetchStandings(selectedId!);
    }
  };

  if (selectedId && tournamentData) {
    return (
      <div className="min-h-screen bg-zinc-50">
        {/* Header */}
        <header className="bg-white border-b border-zinc-200 sticky top-0 z-10">
          <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
            <button 
              onClick={() => setSelectedId(null)}
              className="flex items-center gap-2 text-zinc-600 hover:text-zinc-900 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              <span className="font-medium">Quay lại</span>
            </button>
            <h1 className="text-lg font-bold truncate max-w-[200px] sm:max-w-none">{tournamentData.name}</h1>
            <div className="w-10"></div> {/* Spacer */}
          </div>
          
          {/* Tabs */}
          <div className="max-w-5xl mx-auto px-4 flex gap-6 overflow-x-auto no-scrollbar">
            {[
              { id: 'info', label: 'Thông tin', icon: LayoutDashboard },
              { id: 'players', label: 'Cầu thủ', icon: Users },
              { id: 'matches', label: 'Lịch đấu', icon: Calendar },
              { id: 'standings', label: 'Bảng xếp hạng', icon: Trophy },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 py-4 border-b-2 transition-all whitespace-nowrap ${
                  activeTab === tab.id 
                    ? 'border-indigo-600 text-indigo-600' 
                    : 'border-transparent text-zinc-500 hover:text-zinc-700'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                <span className="text-sm font-medium">{tab.label}</span>
              </button>
            ))}
          </div>
        </header>

        <main className="max-w-5xl mx-auto px-4 py-8">
          {statusMsg && (
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              className={`mb-6 p-4 rounded-xl flex items-center gap-3 border ${
                statusMsg.type === 'success' 
                  ? 'bg-emerald-50 border-emerald-100 text-emerald-700' 
                  : 'bg-rose-50 border-rose-100 text-rose-700'
              }`}
            >
              <div className={`w-2 h-2 rounded-full ${statusMsg.type === 'success' ? 'bg-emerald-500' : 'bg-rose-500'}`} />
              <span className="text-sm font-medium">{statusMsg.text}</span>
            </motion.div>
          )}
          
          <AnimatePresence mode="wait">
            {activeTab === 'info' && (
              <motion.div 
                key="info"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                <div className="bg-white rounded-2xl p-6 border border-zinc-200 shadow-sm">
                  <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl font-bold">Chi tiết giải đấu</h2>
                    <button 
                      onClick={() => setShowEditModal(true)}
                      className="text-indigo-600 text-sm font-bold flex items-center gap-1 hover:underline"
                    >
                      <Settings className="w-4 h-4" />
                      CHỈNH SỬA
                    </button>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <div className="flex items-start gap-3">
                        <Calendar className="w-5 h-5 text-zinc-400 mt-0.5" />
                        <div>
                          <p className="text-xs text-zinc-400 uppercase font-bold tracking-wider">Thời gian</p>
                          <p className="text-zinc-900">{tournamentData.date || 'Chưa xác định'}</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <MapPin className="w-5 h-5 text-zinc-400 mt-0.5" />
                        <div>
                          <p className="text-xs text-zinc-400 uppercase font-bold tracking-wider">Địa điểm</p>
                          <p className="text-zinc-900">{tournamentData.location || 'Chưa xác định'}</p>
                        </div>
                      </div>
                    </div>
                    <div>
                      <p className="text-xs text-zinc-400 uppercase font-bold tracking-wider mb-1">Thể lệ thi đấu</p>
                      <div className="bg-zinc-50 rounded-lg p-4 text-zinc-700 text-sm whitespace-pre-wrap">
                        {tournamentData.rules || 'Chưa có thông tin thể lệ.'}
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'players' && (
              <motion.div 
                key="players"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                <div className="bg-white rounded-2xl p-6 border border-zinc-200 shadow-sm">
                  <h2 className="text-xl font-bold mb-4">Nhập danh sách cầu thủ</h2>
                  <p className="text-sm text-zinc-500 mb-4">Nhập tên các cầu thủ, phân tách bằng dấu phẩy (,)</p>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <input 
                      className="flex-1 px-4 py-2 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                      placeholder="VD: Nguyễn Văn A, Trần Thị B, Lê Văn C..."
                      value={playerInput}
                      onChange={e => setPlayerInput(e.target.value)}
                    />
                    <button 
                      onClick={handleAddPlayers}
                      className="w-full sm:w-auto px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2 font-bold"
                    >
                      <Plus className="w-4 h-4" />
                      THÊM
                    </button>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden">
                  <div className="p-4 border-b border-zinc-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <h3 className="font-bold">Danh sách cầu thủ ({tournamentData.players.length})</h3>
                    {tournamentData.players.length >= 4 && (
                      <div className="flex items-center gap-3 w-full sm:w-auto">
                        <div className="flex items-center gap-2 flex-1 sm:flex-none">
                          <span className="text-xs text-zinc-400 font-bold">SỐ VÒNG:</span>
                          <input 
                            type="number" 
                            min="1" 
                            max="10"
                            className="w-12 h-8 text-center border border-zinc-200 rounded text-xs font-bold"
                            value={rounds}
                            onChange={e => setRounds(parseInt(e.target.value) || 1)}
                          />
                        </div>
                        <button 
                          onClick={handleGenerateSchedule}
                          disabled={isGenerating}
                          className={`flex-1 sm:flex-none text-xs font-bold flex items-center justify-center gap-1 px-4 py-2 rounded-lg transition-all ${
                            isGenerating 
                              ? 'bg-zinc-100 text-zinc-400 cursor-not-allowed' 
                              : 'bg-indigo-50 text-indigo-600 hover:bg-indigo-100 border border-indigo-100'
                          }`}
                        >
                          {isGenerating ? (
                            <div className="w-3 h-3 border-2 border-zinc-400 border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <Play className="w-3 h-3" />
                          )}
                          {isGenerating ? 'ĐANG TẠO...' : 'TẠO LỊCH'}
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 p-6">
                    {tournamentData.players.map((p: Player, i: number) => (
                      <div key={p.id} className="flex items-center gap-3 p-3 bg-zinc-50 rounded-xl border border-zinc-100">
                        <span className="text-xs font-bold text-zinc-400">{i + 1}</span>
                        <span className="text-sm font-medium text-zinc-800 truncate">{p.name}</span>
                      </div>
                    ))}
                    {tournamentData.players.length === 0 && (
                      <div className="col-span-full text-center py-12 text-zinc-400">
                        Chưa có cầu thủ nào. Hãy thêm cầu thủ ở trên.
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'matches' && (
              <motion.div 
                key="matches"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-4"
              >
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
                  <h2 className="text-xl font-bold">Lịch thi đấu</h2>
                  <div className="flex items-center gap-3 w-full sm:w-auto">
                    <div className="flex items-center gap-2 flex-1 sm:flex-none">
                      <span className="text-xs text-zinc-400 font-bold">SỐ VÒNG:</span>
                      <input 
                        type="number" 
                        min="1" 
                        max="10"
                        className="w-12 h-8 text-center border border-zinc-200 rounded text-xs font-bold"
                        value={rounds}
                        onChange={e => setRounds(parseInt(e.target.value) || 1)}
                      />
                    </div>
                    <button 
                      onClick={handleGenerateSchedule}
                      disabled={isGenerating}
                      className={`flex-1 sm:flex-none text-xs font-bold flex items-center justify-center gap-1 px-4 py-2 rounded-lg transition-all ${
                        isGenerating ? 'text-zinc-300 cursor-not-allowed' : 'text-zinc-500 hover:text-zinc-800'
                      }`}
                    >
                      <Settings className={`w-4 h-4 ${isGenerating ? 'animate-spin' : ''}`} />
                      {isGenerating ? 'ĐANG TẠO...' : 'TẠO LẠI LỊCH'}
                    </button>
                  </div>
                </div>

                {tournamentData.matches.length === 0 ? (
                  <div className="bg-white rounded-2xl p-12 text-center border border-zinc-200 shadow-sm">
                    <Calendar className="w-12 h-12 text-zinc-200 mx-auto mb-4" />
                    <p className="text-zinc-500">Chưa có lịch thi đấu. Hãy thêm cầu thủ và nhấn "Tạo lịch thi đấu".</p>
                  </div>
                ) : (
                  <div className="grid gap-4">
                    {tournamentData.matches.map((m: Match) => (
                      <MatchRow 
                        key={m.id} 
                        match={m} 
                        onSave={(s1, s2) => handleUpdateScore(m.id, s1, s2)} 
                      />
                    ))}
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === 'standings' && (
              <motion.div 
                key="standings"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left min-w-[700px]">
                      <thead>
                        <tr className="bg-zinc-50 border-b border-zinc-200">
                          <th className="px-4 sm:px-6 py-4 text-xs font-bold text-zinc-400 uppercase tracking-wider">Hạng</th>
                          <th className="px-4 sm:px-6 py-4 text-xs font-bold text-zinc-400 uppercase tracking-wider">Cầu thủ</th>
                          <th className="px-4 sm:px-6 py-4 text-xs font-bold text-zinc-400 uppercase tracking-wider text-center">Trận</th>
                          <th className="px-4 sm:px-6 py-4 text-xs font-bold text-zinc-400 uppercase tracking-wider text-center">Điểm</th>
                          <th className="px-4 sm:px-6 py-4 text-xs font-bold text-zinc-400 uppercase tracking-wider text-center">Thắng</th>
                          <th className="px-4 sm:px-6 py-4 text-xs font-bold text-zinc-400 uppercase tracking-wider text-center">Bại</th>
                          <th className="px-4 sm:px-6 py-4 text-xs font-bold text-zinc-400 uppercase tracking-wider text-center">Điểm +</th>
                          <th className="px-4 sm:px-6 py-4 text-xs font-bold text-zinc-400 uppercase tracking-wider text-center">Điểm -</th>
                          <th className="px-4 sm:px-6 py-4 text-xs font-bold text-zinc-400 uppercase tracking-wider text-center">Hiệu số</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100">
                        {standings.map((s, i) => (
                          <tr key={s.id} className="hover:bg-zinc-50 transition-colors">
                            <td className="px-4 sm:px-6 py-4">
                              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                                i === 0 ? 'bg-amber-100 text-amber-700' : 
                                i === 1 ? 'bg-zinc-200 text-zinc-700' :
                                i === 2 ? 'bg-orange-100 text-orange-700' : 'text-zinc-400'
                              }`}>
                                {i + 1}
                              </div>
                            </td>
                            <td className="px-4 sm:px-6 py-4 font-semibold text-zinc-900">{s.name}</td>
                            <td className="px-4 sm:px-6 py-4 text-center text-zinc-600">{s.played}</td>
                            <td className="px-4 sm:px-6 py-4 text-center font-black text-indigo-600 bg-indigo-50/30">{s.points}</td>
                            <td className="px-4 sm:px-6 py-4 text-center font-bold text-emerald-600">{s.won}</td>
                            <td className="px-4 sm:px-6 py-4 text-center text-rose-600">{s.lost}</td>
                            <td className="px-4 sm:px-6 py-4 text-center text-zinc-500">{s.pointsFor}</td>
                            <td className="px-4 sm:px-6 py-4 text-center text-zinc-500">{s.pointsAgainst}</td>
                            <td className={`px-4 sm:px-6 py-4 text-center font-bold ${s.diff >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                              {s.diff > 0 ? `+${s.diff}` : s.diff}
                            </td>
                          </tr>
                        ))}
                        {standings.length === 0 && (
                          <tr>
                            <td colSpan={9} className="px-6 py-12 text-center text-zinc-400">
                              Chưa có dữ liệu xếp hạng.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {showCreateModal && (
          <TournamentModal 
            onClose={() => setShowCreateModal(false)} 
            onSaved={fetchTournaments} 
            mode="create"
          />
        )}

        {showEditModal && tournamentData && (
          <TournamentModal 
            onClose={() => setShowEditModal(false)} 
            onSaved={() => {
              fetchTournaments();
              fetchTournamentDetail(selectedId!);
            }} 
            initialData={tournamentData}
            mode="edit"
          />
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 p-4 sm:p-8">
      <div className="max-w-5xl mx-auto">
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-black text-zinc-900 tracking-tight">PICKLEBALL</h1>
            <p className="text-zinc-500">Quản lý giải đấu chuyên nghiệp</p>
          </div>
          <button 
            onClick={() => setShowCreateModal(true)}
            className="w-full sm:w-auto bg-indigo-600 text-white px-6 py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all"
          >
            <Plus className="w-5 h-5" />
            TẠO GIẢI MỚI
          </button>
        </header>

        {tournaments.length === 0 ? (
          <div className="bg-white rounded-3xl p-16 text-center border-2 border-dashed border-zinc-200">
            <Trophy className="w-16 h-16 text-zinc-200 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-zinc-400">Chưa có giải đấu nào</h2>
            <p className="text-zinc-400 mt-2">Hãy bắt đầu bằng cách tạo giải đấu đầu tiên của bạn.</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {tournaments.map(t => (
              <TournamentCard 
                key={t.id} 
                tournament={t} 
                onClick={() => setSelectedId(t.id)} 
              />
            ))}
          </div>
        )}
      </div>

      {showCreateModal && (
        <TournamentModal 
          onClose={() => setShowCreateModal(false)} 
          onSaved={fetchTournaments} 
          mode="create"
        />
      )}

      {showEditModal && tournamentData && (
        <TournamentModal 
          onClose={() => setShowEditModal(false)} 
          onSaved={() => {
            fetchTournaments();
            fetchTournamentDetail(selectedId!);
          }} 
          initialData={tournamentData}
          mode="edit"
        />
      )}
    </div>
  );
}

const MatchRow = ({ match, onSave }: { match: Match, onSave: (s1: number, s2: number) => void | Promise<void>, key?: any }) => {
  const [s1, setS1] = useState(match.score1);
  const [s2, setS2] = useState(match.score2);
  const [isEditing, setIsEditing] = useState(match.status === 0);
  const isCompleted = match.status === 1;

  useEffect(() => {
    setS1(match.score1);
    setS2(match.score2);
    setIsEditing(match.status === 0);
  }, [match.id, match.score1, match.score2, match.status]);

  const handleSave = async () => {
    await onSave(s1, s2);
    setIsEditing(false);
  };

  return (
    <div className={`bg-white rounded-xl border p-4 flex flex-col items-center gap-4 transition-all ${
      isCompleted && !isEditing ? 'border-zinc-100 bg-zinc-50/50' : 'border-zinc-200 shadow-sm'
    }`}>
      <div className="w-full flex flex-row items-center justify-between gap-2 sm:gap-6">
        {/* Team 1 */}
        <div className="flex-1 text-right">
          <div className="flex flex-col items-end">
            <span className="font-bold text-zinc-900 text-sm sm:text-lg leading-tight truncate w-full text-right">{match.player1a_name}</span>
            <span className="text-zinc-400 text-[10px] font-medium">+</span>
            <span className="font-bold text-zinc-900 text-sm sm:text-lg leading-tight truncate w-full text-right">{match.player1b_name}</span>
          </div>
        </div>
        
        {/* Score Display/Inputs */}
        <div className="flex items-center gap-1 sm:gap-4 bg-white p-1 sm:p-2 rounded-xl sm:rounded-2xl border border-zinc-100 shadow-sm">
          {isEditing ? (
            <>
              <input 
                type="number"
                className="w-10 h-10 sm:w-16 sm:h-12 text-center border border-zinc-300 rounded-lg sm:rounded-xl font-black text-lg sm:text-2xl focus:ring-2 focus:ring-indigo-500 outline-none bg-white shadow-inner"
                value={s1}
                onChange={e => setS1(parseInt(e.target.value) || 0)}
              />
              <div className="flex flex-col items-center gap-0.5">
                <span className="text-zinc-300 font-black text-xs sm:text-xl">VS</span>
              </div>
              <input 
                type="number"
                className="w-10 h-10 sm:w-16 sm:h-12 text-center border border-zinc-300 rounded-lg sm:rounded-xl font-black text-lg sm:text-2xl focus:ring-2 focus:ring-indigo-500 outline-none bg-white shadow-inner"
                value={s2}
                onChange={e => setS2(parseInt(e.target.value) || 0)}
              />
            </>
          ) : (
            <div className="flex items-center gap-4 px-4 py-2">
              <span className={`text-2xl sm:text-4xl font-black ${s1 > s2 ? 'text-indigo-600' : 'text-zinc-400'}`}>{s1}</span>
              <span className="text-zinc-200 font-black text-xl">:</span>
              <span className={`text-2xl sm:text-4xl font-black ${s2 > s1 ? 'text-indigo-600' : 'text-zinc-400'}`}>{s2}</span>
            </div>
          )}
        </div>

        {/* Team 2 */}
        <div className="flex-1 text-left">
          <div className="flex flex-col items-start">
            <span className="font-bold text-zinc-900 text-sm sm:text-lg leading-tight truncate w-full text-left">{match.player2a_name}</span>
            <span className="text-zinc-400 text-[10px] font-medium">+</span>
            <span className="font-bold text-zinc-900 text-sm sm:text-lg leading-tight truncate w-full text-left">{match.player2b_name}</span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3 w-full pt-2 border-t border-zinc-50">
        {isEditing ? (
          <>
            {isCompleted && (
              <button 
                onClick={() => setIsEditing(false)}
                className="px-4 py-3 rounded-xl font-bold text-zinc-500 hover:bg-zinc-100 transition-all"
              >
                HỦY
              </button>
            )}
            <button 
              onClick={handleSave}
              className="flex-1 py-3 bg-indigo-600 text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-indigo-700 shadow-lg shadow-indigo-100 transition-all"
            >
              <Save className="w-5 h-5" />
              {isCompleted ? 'CẬP NHẬT KẾT QUẢ' : 'LƯU TỶ SỐ'}
            </button>
          </>
        ) : (
          <button 
            onClick={() => setIsEditing(true)}
            className="flex-1 py-3 bg-white text-zinc-600 border border-zinc-200 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-zinc-50 transition-all"
          >
            <Edit2 className="w-4 h-4" />
            SỬA KẾT QUẢ
          </button>
        )}
      </div>
    </div>
  );
};
