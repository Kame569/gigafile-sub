import { useState } from 'react';
import api from '../api/client';
import { Trash2, HardDrive, DownloadCloud, FileText, Settings, Key, File as FileIcon } from 'lucide-react';

export default function AdminPage() {
    const [stats, setStats] = useState<any>(null);
    const [groups, setGroups] = useState<any[]>([]);
    const [password, setPassword] = useState('');
    const [authorized, setAuthorized] = useState(false);
    const [tab, setTab] = useState<'files' | 'settings'>('files');

    // Change Password State
    const [newPassword, setNewPassword] = useState('');
    const [msg, setMsg] = useState('');

    // Enable Credentials for Cookie
    api.defaults.withCredentials = true;

    const login = async () => {
        try {
            await api.post('/admin/login', { password });
            setAuthorized(true);
            loadData();
        } catch (err) {
            alert('パスワードが正しくありません');
        }
    };

    const loadData = async () => {
        try {
            // getFiles now returns Groups
            const res = await api.get('/admin/files');
            setGroups(res.data.data);
            // Mock stats for V2 as endpoint not fully updated for groups stat? 
            // Use client side calc for now or simple stats
            const totalDL = res.data.data.reduce((acc: number, g: any) => acc + g.files.reduce((a: number, f: any) => a + f.downloads, 0), 0);
            const totalSize = res.data.data.reduce((acc: number, g: any) => acc + Number(g.totalSize), 0);
            setStats({
                fileCount: res.data.total, // Is group count actually
                totalDownloads: totalDL,
                totalUsedSize: totalSize
            });
        } catch (err) {
            console.error(err);
        }
    };

    const deleteGroup = async (id: string) => {
        if (!confirm('本当に削除しますか？')) return;
        try {
            await api.delete(`/admin/group/${id}`);
            loadData();
        } catch (err) {
            console.error(err);
        }
    };

    const changePassword = async () => {
        try {
            await api.post('/admin/change-password', { newPassword });
            setMsg('パスワードを変更しました');
            setNewPassword('');
        } catch (err) {
            setMsg('エラーが発生しました');
        }
    };

    if (!authorized) {
        return (
            <div className="page-center">
                <div className="glass container" style={{ maxWidth: '400px', textAlign: 'center' }}>
                    <h2>管理者ログイン</h2>
                    <input
                        type="password"
                        className="input"
                        placeholder="パスワード"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && login()}
                        style={{ marginBottom: '20px' }}
                    />
                    <button className="btn btn-primary" onClick={login}>ログイン</button>
                </div>
            </div>
        );
    }

    return (
        <div className="container" style={{ paddingBottom: '100px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '40px' }}>
                <h1>ダッシュボード</h1>
                <div style={{ display: 'flex', gap: '10px' }}>
                    <button className={`btn ${tab === 'files' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab('files')}>ファイル管理</button>
                    <button className={`btn ${tab === 'settings' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab('settings')}>設定</button>
                </div>
            </div>

            {tab === 'files' && (
                <>
                    {/* Stats */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px', marginBottom: '40px' }}>
                        <StatCard icon={<FileText />} title="共有グループ数" value={stats?.fileCount || 0} color="var(--primary)" />
                        <StatCard icon={<DownloadCloud />} title="総ダウンロード数" value={stats?.totalDownloads || 0} color="#3b82f6" />
                        <StatCard icon={<HardDrive />} title="使用容量" value={`${(Number(stats?.totalUsedSize || 0) / 1024 / 1024).toFixed(2)} MB`} color="#ec4899" />
                    </div>

                    {/* List */}
                    <div className="glass" style={{ padding: '20px', overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                            <thead>
                                <tr style={{ borderBottom: '1px solid var(--glass-border)' }}>
                                    <th style={{ padding: '15px' }}>日付</th>
                                    <th style={{ padding: '15px' }}>内容 (プレビュー)</th>
                                    <th style={{ padding: '15px' }}>IPアドレス</th>
                                    <th style={{ padding: '15px' }}>サイズ</th>
                                    <th style={{ padding: '15px' }}>アクション</th>
                                </tr>
                            </thead>
                            <tbody>
                                {groups.map(group => (
                                    <tr key={group.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                        <td style={{ padding: '15px' }}>{new Date(group.uploadDate).toLocaleDateString('ja-JP')}</td>
                                        <td style={{ padding: '15px' }}>
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                                                {group.files.map((f: any) => {
                                                    const isImg = f.mimeType.startsWith('image/');
                                                    return (
                                                        <div key={f.id} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                            {isImg ? (
                                                                <img src={`${api.defaults.baseURL}/file/${f.id}/preview`} style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '4px' }} />
                                                            ) : <FileIcon size={20} />}
                                                            <span style={{ fontSize: '0.9rem' }}>{f.originalName}</span>
                                                        </div>
                                                    )
                                                })}
                                            </div>
                                        </td>
                                        <td style={{ padding: '15px', fontFamily: 'monospace' }}>{group.ipAddress || 'Unknown'}</td>
                                        <td style={{ padding: '15px' }}>{(Number(group.totalSize) / 1024 / 1024).toFixed(1)} MB</td>
                                        <td style={{ padding: '15px' }}>
                                            <button onClick={() => deleteGroup(group.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444' }}>
                                                <Trash2 size={18} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </>
            )}

            {tab === 'settings' && (
                <div className="glass container" style={{ maxWidth: '600px', padding: '40px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '30px' }}>
                        <Settings size={32} />
                        <h2>管理者設定</h2>
                    </div>

                    <div className="input-group">
                        <label style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}><Key /> 新しいパスワード</label>
                        <input
                            type="password"
                            className="input"
                            value={newPassword}
                            onChange={e => setNewPassword(e.target.value)}
                        />
                    </div>

                    <button className="btn btn-primary" style={{ marginTop: '20px' }} onClick={changePassword}>変更を保存</button>
                    {msg && <p style={{ marginTop: '20px', color: '#4ade80' }}>{msg}</p>}
                </div>
            )}
        </div>
    );
}

function StatCard({ icon, title, value, color }: any) {
    return (
        <div className="glass" style={{ padding: '30px', display: 'flex', alignItems: 'center', gap: '20px' }}>
            <div style={{ padding: '15px', borderRadius: '12px', background: `${color}30`, color: color }}>
                {icon}
            </div>
            <div>
                <div style={{ opacity: 0.7, fontSize: '0.9rem' }}>{title}</div>
                <div style={{ fontSize: '1.8rem', fontWeight: 'bold' }}>{value}</div>
            </div>
        </div>
    );
}
