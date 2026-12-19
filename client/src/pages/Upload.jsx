import { useState, useRef } from 'react';
import GlassCard from '../components/GlassCard';
import AnimatedButton from '../components/AnimatedButton';
import { Upload as UploadIcon, X, Plus, Image as ImageIcon, Film, MapPin, Tag } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../utils/api';

const categories = [
    { id: 'COLLEGE_EVENT', name: '🎓 College Event' },
    { id: 'CONCERT', name: '🎵 Concert' },
    { id: 'LOCAL_FESTIVAL', name: '🎉 Local Festival' },
    { id: 'CONFERENCE', name: '🏛 College Conference' },
];

const Upload = () => {
    const [file, setFile] = useState(null);
    const [preview, setPreview] = useState(null);
    const [fileType, setFileType] = useState(null);
    const [caption, setCaption] = useState('');
    const [category, setCategory] = useState('COLLEGE_EVENT');
    const [location, setLocation] = useState('');
    const [hashtags, setHashtags] = useState('');
    const [isUploading, setIsUploading] = useState(false);

    const fileInputRef = useRef(null);

    const handleFileChange = (e) => {
        const selectedFile = e.target.files[0];
        if (selectedFile) {
            setFile(selectedFile);
            setFileType(selectedFile.type.startsWith('image/') ? 'IMAGE' : 'VIDEO');
            const reader = new FileReader();
            reader.onloadend = () => setPreview(reader.result);
            reader.readAsDataURL(selectedFile);
        }
    };

    const clearFile = () => {
        setFile(null);
        setPreview(null);
        setFileType(null);
    };

    const handleUpload = async (e) => {
        e.preventDefault();
        if (!preview) return;

        setIsUploading(true);
        try {
            const response = await api.post('/posts', {
                caption,
                mediaUrl: preview, // For simplicity in dev, we use base64 preview as the URL.
                mediaType: fileType,
                category,
                location,
                hashtags: hashtags.split(' ').filter(tag => tag.startsWith('#')).map(tag => tag.slice(1))
            });

            alert('Event posted successfully!');
            window.location.href = '/';
        } catch (error) {
            console.error('Upload error:', error);
            alert(error.response?.data?.message || 'Failed to post event');
        } finally {
            setIsUploading(false);
        }
    };

    return (
        <div className="py-8 px-4 md:px-8 flex justify-center">
            <div className="w-full max-w-4xl">
                <h1 className="text-4xl font-bold text-white mb-8">Post New Event</h1>

                <form onSubmit={handleUpload}>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        {/* Media Upload Box */}
                        <div className="space-y-4">
                            <GlassCard className="aspect-square relative flex items-center justify-center border-2 border-dashed border-white/20 hover:border-red-500/50 transition-colors">
                                <input
                                    type="file"
                                    ref={fileInputRef}
                                    onChange={handleFileChange}
                                    className="hidden"
                                    accept="image/*,video/*"
                                />

                                <AnimatePresence mode="wait">
                                    {!preview ? (
                                        <motion.div
                                            key="upload-prompt"
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            exit={{ opacity: 0 }}
                                            className="text-center cursor-pointer p-8"
                                            onClick={() => fileInputRef.current.click()}
                                        >
                                            <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4">
                                                <UploadIcon size={40} className="text-gray-400" />
                                            </div>
                                            <p className="text-xl font-medium text-white">Choose an image or video</p>
                                            <p className="text-gray-500 mt-2">Maximum file size: 50MB</p>
                                        </motion.div>
                                    ) : (
                                        <motion.div
                                            key="preview"
                                            initial={{ opacity: 0, scale: 0.95 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            className="w-full h-full relative"
                                        >
                                            <button
                                                onClick={clearFile}
                                                className="absolute top-4 right-4 z-10 p-2 bg-black/50 hover:bg-red-500 rounded-full text-white transition-colors"
                                            >
                                                <X size={20} />
                                            </button>

                                            {fileType === 'IMAGE' ? (
                                                <img src={preview} className="w-full h-full object-cover rounded-xl" />
                                            ) : (
                                                <video src={preview} controls className="w-full h-full object-cover rounded-xl" />
                                            )}
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </GlassCard>

                            <div className="flex gap-4">
                                <div className="flex-1 glass-panel p-4 flex items-center gap-3">
                                    <ImageIcon size={20} className="text-blue-400" />
                                    <span className="text-sm text-gray-300">Images (JPG, PNG, WEBP)</span>
                                </div>
                                <div className="flex-1 glass-panel p-4 flex items-center gap-3">
                                    <Film size={20} className="text-red-400" />
                                    <span className="text-sm text-gray-300">Videos (MP4, WEBM)</span>
                                </div>
                            </div>
                        </div>

                        {/* Details Box */}
                        <div className="space-y-6">
                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-gray-400 uppercase tracking-wider">Caption</label>
                                    <textarea
                                        className="w-full glass-input min-h-[120px] resize-none"
                                        placeholder="Describe your event... e.g. 'Can't wait for the cultural fest! 🎭'"
                                        value={caption}
                                        onChange={(e) => setCaption(e.target.value)}
                                        required
                                    />
                                </div>

                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-gray-400 uppercase tracking-wider">Category</label>
                                    <div className="grid grid-cols-2 gap-2">
                                        {categories.map((cat) => (
                                            <button
                                                key={cat.id}
                                                type="button"
                                                onClick={() => setCategory(cat.id)}
                                                className={`p-3 rounded-xl text-sm font-medium transition-all ${category === cat.id
                                                    ? 'bg-red-500 text-white shadow-lg'
                                                    : 'glass-panel text-gray-400 hover:text-white'
                                                    }`}
                                            >
                                                {cat.name}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="space-y-2 relative">
                                    <label className="text-sm font-medium text-gray-400 uppercase tracking-wider flex items-center gap-2">
                                        <MapPin size={16} /> Location (Optional)
                                    </label>
                                    <input
                                        type="text"
                                        className="w-full glass-input"
                                        placeholder="e.g. SRM University Arena"
                                        value={location}
                                        onChange={(e) => setLocation(e.target.value)}
                                    />
                                </div>

                                <div className="space-y-2 relative">
                                    <label className="text-sm font-medium text-gray-400 uppercase tracking-wider flex items-center gap-2">
                                        <Tag size={16} /> Hashtags
                                    </label>
                                    <input
                                        type="text"
                                        className="w-full glass-input"
                                        placeholder="e.g. #SRM #Culturals2025"
                                        value={hashtags}
                                        onChange={(e) => setHashtags(e.target.value)}
                                    />
                                </div>
                            </div>

                            <div className="pt-4">
                                <AnimatedButton
                                    type="submit"
                                    className="w-full py-4 text-xl"
                                    disabled={!preview || isUploading}
                                >
                                    {isUploading ? (
                                        <div className="flex items-center gap-2">
                                            <div className="spinner w-5 h-5" />
                                            <span>Posting...</span>
                                        </div>
                                    ) : (
                                        <div className="flex items-center gap-2">
                                            <Plus size={24} />
                                            <span>Post Event</span>
                                        </div>
                                    )}
                                </AnimatedButton>
                            </div>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default Upload;
