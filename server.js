const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.get('/', (_, res) => {
  res.send(`
<!DOCTYPE html>
<html lang="ar">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>📹 دردشة فيديو WebRTC</title>
  <style>
    body {
      margin: 0;
      font-family: sans-serif;
      background: #f0f0f0;
      text-align: center;
    }
    header {
      background: #2196f3;
      color: white;
      padding: 15px;
      font-size: 24px;
    }
    main {
      padding: 20px;
    }
    video {
      width: 45%;
      max-width: 400px;
      margin: 10px;
      border-radius: 10px;
      border: 3px solid #2196f3;
      box-shadow: 0 0 10px rgba(0,0,0,0.2);
    }
    .controls {
      margin-top: 20px;
    }
    button {
      padding: 10px 20px;
      font-size: 16px;
      border: none;
      background: #2196f3;
      color: white;
      border-radius: 6px;
      cursor: pointer;
    }
    button:hover {
      background: #1976d2;
    }
  </style>
</head>
<body>
  <header><h1>📹 دردشة فيديو</h1></header>
  <main>
    <video id="localVideo" autoplay muted playsinline></video>
    <video id="remoteVideo" autoplay playsinline></video>
    <div class="controls">
      <button onclick="toggleAudio()">🔇 كتم الصوت</button>
    </div>
  </main>
  <script src="/socket.io/socket.io.js"></script>
  <script>
    const socket = io();
    let localStream;
    let peerConnection;
    const config = {
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
    };
    const localVideo = document.getElementById('localVideo');
    const remoteVideo = document.getElementById('remoteVideo');

    navigator.mediaDevices.getUserMedia({ video: true, audio: true })
      .then(stream => {
        localVideo.srcObject = stream;
        localStream = stream;

        peerConnection = new RTCPeerConnection(config);
        stream.getTracks().forEach(track => {
          peerConnection.addTrack(track, stream);
        });

        peerConnection.onicecandidate = e => {
          if (e.candidate) {
            socket.emit('ice-candidate', e.candidate);
          }
        };

        peerConnection.ontrack = e => {
          remoteVideo.srcObject = e.streams[0];
        };

        peerConnection.createOffer()
          .then(offer => {
            peerConnection.setLocalDescription(offer);
            socket.emit('offer', offer);
          });

      }).catch(err => {
        alert('⚠️ تأكد من صلاحيات الكاميرا والميكروفون');
        console.error(err);
      });

    socket.on('offer', offer => {
      if (!peerConnection) return;

      peerConnection.setRemoteDescription(new RTCSessionDescription(offer));
      peerConnection.createAnswer()
        .then(answer => {
          peerConnection.setLocalDescription(answer);
          socket.emit('answer', answer);
        });
    });

    socket.on('answer', answer => {
      peerConnection.setRemoteDescription(new RTCSessionDescription(answer));
    });

    socket.on('ice-candidate', candidate => {
      peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
    });

    function toggleAudio() {
      const audioTrack = localStream.getAudioTracks()[0];
      audioTrack.enabled = !audioTrack.enabled;
    }
  </script>
</body>
</html>
  `);
});

io.on('connection', socket => {
  console.log('🟢 مستخدم متصل:', socket.id);

  socket.on('offer', data => {
    socket.broadcast.emit('offer', data);
  });

  socket.on('answer', data => {
    socket.broadcast.emit('answer', data);
  });

  socket.on('ice-candidate', data => {
    socket.broadcast.emit('ice-candidate', data);
  });

  socket.on('disconnect', () => {
    console.log('🔴 تم فصل:', socket.id);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`🚀 Running on http://localhost:${PORT}`));