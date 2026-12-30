import React, { useEffect, useState, useRef } from 'react';
import io from 'socket.io-client';
import axios from 'axios';

const socket = io('http://localhost:5000');

function WatchRoom({ watchSpaceId }) {
    const [playbackState, setPlaybackState] = useState({ state: 'pause', positionSeconds: 0 });
    const [aiResponse, setAiResponse] = useState('');
    const videoRef = useRef(null);

    useEffect(() => {
        socket.emit('room.join', { watchSpaceId });

        socket.on('room.playback.update', (data) => {
            setPlaybackState(data);
            if (videoRef.current) {
                videoRef.current.currentTime = data.positionSeconds;
                if (data.state === 'play') videoRef.current.play();
                else videoRef.current.pause();
            }
        });
    }, [watchSpaceId]);

    const handlePlaybackChange = (state) => {
        const newState = { 
            watchSpaceId, 
            state, 
            positionSeconds: videoRef.current ? videoRef.current.currentTime : 0 
        };
        socket.emit('room.playback.update', newState);
    };

    const askAi = async () => {
        const res = await axios.post(`http://localhost:5000/api/v1/watch-spaces/${watchSpaceId}/ai/ask`, {
            userId: 'u_1',
            currentTs: videoRef.current.currentTime,
            question: 'Who is this?'
        });
        setAiResponse(res.data.answer);
    };

    return (
        <div>
            <h1>Watch Room: {watchSpaceId}</h1>
            <video ref={videoRef} src="https://www.w3schools.com/html/mov_bbb.mp4" width="600" />
            <div>
                <button onClick={() => handlePlaybackChange('play')}>Play</button>
                <button onClick={() => handlePlaybackChange('pause')}>Pause</button>
                <button onClick={askAi}>Ask AI</button>
            </div>
            <p>AI: {aiResponse}</p>
        </div>
    );
}

export default WatchRoom;
