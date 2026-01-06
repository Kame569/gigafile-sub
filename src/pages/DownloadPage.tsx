import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api from '../api/client';
import { Download, File as FileIcon, Archive, QrCode, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
// QRCode lib not installed in frontend, we fetch image from backend.

interface FileInfo {
    id: string;
    originalName: string;
    size: string;
    mimeType: string;
    downloads: number;
}

interface GroupInfo {
    id: string;
    expiresAt: string;
    totalSize: string;
    hasPassword: boolean;
    files: FileInfo[];
}

export default function DownloadPage() {
    const { uuid } = useParams<{ uuid: string }>(); // This is groupId now
    const [group, setGroup] = useState<GroupInfo | null>(null);
    const [error, setError] = useState('');
    const [showQr, setShowQr] = useState(false);

    // Use current URL for QR
    const currentUrl = window.location.href;
    const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(currentUrl)}`;
    // Or use backend if we prefer. But simple external API for QR is easier for frontend-only dynamic display if backend one was just for specific file ID. 
    // Wait, user asked: "QR code is http://localhost:5173/download/... same as URL specified". 
    // Let's use the simple implementation of using an img tag with a QR generator service or the backend one. 
    // Backend one was /api/file/:uuid/qr. Now we have /download/:groupId. 
    // Let's stick to generating it here or using a service to ensure it matches CURRENT url (which might be the custom domain).

    useEffect(() => {
        const loadData = async () => {
            try {
                const { data } = await api.get(`/file/share/${uuid}`); // Updated route
                setGroup(data);
            } catch (err: any) {
                setError(err.response?.data?.error || 'ファイルが見つかりません');
            }
        };
        if (uuid) loadData();
    }, [uuid]);

    if (error) {
        return (
            <div className="page-center">
                <div className="glass container" style={{ maxWidth: '500px', textAlign: 'center', color: '#ef4444' }}>
                    <h2>エラー</h2>
                    <p>{error}</p>
                </div>
            </div>
        );
    }

    if (!group) return <div className="page-center">読み込み中...</div>;

    const timeLeft = () => {
        const remaining = new Date(group.expiresAt).getTime() - Date.now();
        const days = Math.ceil(remaining / (1000 * 60 * 60 * 24));
        const dateStr = new Date(group.expiresAt).toLocaleDateString('ja-JP', { year: 'numeric', month: 'long', day: 'numeric' });
        return `期限：${dateStr} （残り ${days}日）`;
    };

    const downloadZip = () => {
        window.location.href = `${api.defaults.baseURL}/file/share/${group.id}/zip`;
    };

    const downloadFile = (fileId: string) => {
        window.location.href = `${api.defaults.baseURL}/file/${fileId}/download`;
    };

    return (
        <div className="page-center">
            <div className="glass container" style={{ maxWidth: '800px', position: 'relative', display: 'flex', gap: '20px', alignItems: 'flex-start' }}>

                {/* Main Content */}
                <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
                        <h2 style={{ margin: 0 }}>ファイル共有</h2>
                        <div style={{ fontSize: '0.9rem', opacity: 0.7 }}>{timeLeft()}</div>
                    </div>

                    <div style={{ marginBottom: '30px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                            <Archive size={20} color="var(--primary)" />
                            <span>合計サイズ: {(Number(group.totalSize) / 1024 / 1024).toFixed(2)} MB</span>
                        </div>
                        <button className="btn btn-primary" style={{ width: '100%' }} onClick={downloadZip}>
                            <Download size={20} /> まとめてダウンロード (.zip)
                        </button>
                    </div>

                    <h3>ファイル一覧 ({group.files.length})</h3>
                    <div style={{ display: 'grid', gap: '10px' }}>
                        {group.files.map(file => (
                            <div key={file.id} className="glass" style={{ padding: '15px', display: 'flex', alignItems: 'center', gap: '15px' }}>
                                <FileIcon size={24} color="var(--text-color)" />
                                <div style={{ flex: 1, overflow: 'hidden' }}>
                                    <div style={{ fontWeight: 'bold', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{file.originalName}</div>
                                    <div style={{ fontSize: '0.8rem', opacity: 0.7 }}>
                                        {(Number(file.size) / 1024 / 1024).toFixed(2)} MB • {file.downloads} ダウンロード
                                    </div>
                                </div>
                                <button className="btn btn-secondary" style={{ padding: '8px 12px' }} onClick={() => downloadFile(file.id)}>
                                    <Download size={16} />
                                </button>
                            </div>
                        ))}
                    </div>

                    <div style={{ marginTop: '30px', textAlign: 'center' }}>
                        <button className="btn btn-secondary" onClick={() => setShowQr(!showQr)}>
                            <QrCode size={18} /> モバイルで共有
                        </button>
                    </div>
                </div>

                {/* QR Card (Side Animation) */}
                <AnimatePresence>
                    {showQr && (
                        <motion.div
                            initial={{ x: -20, opacity: 0, width: 0 }}
                            animate={{ x: 0, opacity: 1, width: '250px' }}
                            exit={{ x: -20, opacity: 0, width: 0 }}
                            transition={{ ease: "easeOut", duration: 0.4 }}
                            style={{ overflow: 'hidden' }}
                        >
                            <div className="glass" style={{ padding: '20px', display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: '250px' }}>
                                <div style={{ width: '100%', textAlign: 'right', marginBottom: '10px' }}>
                                    <X size={16} style={{ cursor: 'pointer' }} onClick={() => setShowQr(false)} />
                                </div>
                                <img src={qrApiUrl} alt="QR Code" style={{ width: '100%', borderRadius: '8px', border: '5px solid white' }} />
                                <p style={{ marginTop: '15px', fontSize: '0.9rem', textAlign: 'center' }}>スマホのカメラでスキャン</p>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

            </div>
        </div>
    );
}
