import { useState, type ChangeEvent, type DragEvent } from 'react';
import api from '../api/client';
import { Upload, Clock, Lock, CheckCircle, File as FileIcon, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const CHUNK_SIZE = 5 * 1024 * 1024; // 5MB

export default function UploadPage() {
    const [files, setFiles] = useState<File[]>([]);
    const [uploading, setUploading] = useState(false);
    const [progress, setProgress] = useState(0); // Overall progress
    const [currentFileIndex, setCurrentFileIndex] = useState(0);
    const [uploadedUrl, setUploadedUrl] = useState('');

    // Settings
    const [password, setPassword] = useState('');
    const [expiryDays, setExpiryDays] = useState(7);

    const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            setFiles(prev => [...prev, ...Array.from(e.target.files!)]);
        }
    };

    const handleDrop = (e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            setFiles(prev => [...prev, ...Array.from(e.dataTransfer.files)]);
        }
    };

    const removeFile = (index: number) => {
        setFiles(prev => prev.filter((_, i) => i !== index));
    };

    const uploadFiles = async () => {
        setUploading(true);
        setProgress(0);
        setCurrentFileIndex(0);

        try {
            // 1. Create Group
            const { data: groupData } = await api.post('/upload/group/init', {
                password,
                expiryDays
            });
            const groupId = groupData.groupId;

            // 2. Upload Each File
            for (let i = 0; i < files.length; i++) {
                const file = files[i];
                setCurrentFileIndex(i);

                // Init File
                const { data: initData } = await api.post('/upload/file/init');
                const uploadId = initData.uploadId;

                const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
                for (let j = 0; j < totalChunks; j++) {
                    const start = j * CHUNK_SIZE;
                    const end = Math.min(file.size, start + CHUNK_SIZE);
                    const chunk = file.slice(start, end);

                    await api.post(`/upload/chunk?uploadId=${uploadId}&index=${j}`, chunk, {
                        headers: { 'Content-Type': 'application/octet-stream' }
                    });

                    // Calculate progress for current file 
                    // Simple approach: Just show current file being uploaded
                }

                // Finalize File
                await api.post('/upload/file/finalize', {
                    uploadId,
                    groupId, // Link to group
                    originalName: file.name,
                    size: file.size,
                    mimeType: file.type,
                    chunkCount: totalChunks
                });

                // Progress update
                setProgress(Math.round(((i + 1) / files.length) * 100));
            }

            // Done
            const fullUrl = `${window.location.protocol}//${window.location.host}/download/${groupId}`;
            setUploadedUrl(fullUrl);

        } catch (err) {
            console.error(err);
            alert('アップロードに失敗しました。');
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="page-center">
            <div className="glass container" style={{ maxWidth: '600px', padding: '40px' }}>
                <h1 style={{ textAlign: 'center', marginBottom: '30px' }}>ファイル共有</h1>

                <AnimatePresence mode="wait">
                    {!uploadedUrl ? (
                        <motion.div
                            key="upload-form"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            transition={{ ease: "easeOut", duration: 0.3 }}
                        >
                            {/* File Input */}
                            <div
                                style={{
                                    border: '2px dashed var(--glass-border)',
                                    borderRadius: '16px',
                                    padding: '40px',
                                    textAlign: 'center',
                                    marginBottom: '20px',
                                    cursor: 'pointer',
                                    position: 'relative'
                                }}
                                onDragOver={e => e.preventDefault()}
                                onDrop={handleDrop}
                                onClick={() => document.getElementById('file-input')?.click()}
                            >
                                <Upload size={48} color="var(--primary)" style={{ marginBottom: '10px' }} />
                                <h3>クリックまたはファイルをドロップ</h3>
                                <p style={{ opacity: 0.6 }}>複数ファイル対応</p>
                                <input
                                    type="file"
                                    id="file-input"
                                    multiple
                                    style={{ display: 'none' }}
                                    onChange={handleFileChange}
                                />
                            </div>

                            {/* File List */}
                            {files.length > 0 && (
                                <div style={{ marginBottom: '20px', maxHeight: '150px', overflowY: 'auto' }}>
                                    {files.map((f, i) => (
                                        <div key={i} className="glass" style={{ padding: '10px', display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                                            <FileIcon size={16} />
                                            <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.name}</span>
                                            <button onClick={(e) => { e.stopPropagation(); removeFile(i); }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444' }}>
                                                <X size={16} />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* Settings */}
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '30px' }}>
                                <div className="input-group">
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                                        <Lock size={16} /> パスワード
                                    </div>
                                    <input
                                        type="password"
                                        className="input"
                                        placeholder="任意"
                                        value={password}
                                        onChange={e => setPassword(e.target.value)}
                                    />
                                </div>
                                <div className="input-group">
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                                        <Clock size={16} /> 有効期限 (日)
                                    </div>
                                    <input
                                        type="number"
                                        className="input"
                                        min="1" max="30"
                                        value={expiryDays}
                                        onChange={e => setExpiryDays(Number(e.target.value))}
                                    />
                                </div>
                            </div>

                            {/* Action Button */}
                            {uploading ? (
                                <div>
                                    <p style={{ marginBottom: '5px' }}>アップロード中... {files[currentFileIndex]?.name}</p>
                                    <div style={{ background: 'var(--glass-bg)', height: '10px', borderRadius: '5px', overflow: 'hidden' }}>
                                        <div style={{ width: `${progress}%`, background: 'var(--primary)', height: '100%', transition: 'width 0.2s' }} />
                                    </div>
                                    <p style={{ textAlign: 'center', marginTop: '5px' }}>{progress}%</p>
                                </div>
                            ) : (
                                <button
                                    className="btn btn-primary"
                                    style={{ width: '100%' }}
                                    onClick={uploadFiles}
                                    disabled={files.length === 0}
                                >
                                    アップロード開始
                                </button>
                            )}
                        </motion.div>
                    ) : (
                        <motion.div
                            key="success"
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ type: 'spring', stiffness: 200, damping: 20 }}
                        >
                            <div style={{ textAlign: 'center' }}>
                                <CheckCircle size={64} color="#4ade80" style={{ marginBottom: '20px' }} />
                                <h2>アップロード完了！</h2>
                                <p>共有準備ができました。</p>

                                <div className="input-group" style={{ marginTop: '20px' }}>
                                    <input className="input" readOnly value={uploadedUrl} onClick={e => e.currentTarget.select()} />
                                </div>

                                <div style={{ marginTop: '20px', display: 'flex', gap: '10px', justifyContent: 'center' }}>
                                    <a href={uploadedUrl} target="_blank" className="btn btn-secondary">開く</a>
                                    <button className="btn btn-primary" onClick={() => {
                                        setFiles([]); setUploadedUrl('');
                                    }}>続けてアップロード</button>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
}
