// server.js - Paste ini ke Glitch
const express = require('express');
const cors = require('cors');
const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// In-memory storage (ganti dengan database untuk production)
let gameData = {
  players: [],
  admins: {
    Developer: [],
    Streamer: [],
    Admin: []
  },
  lastUpdate: null
};

// 🏠 Home endpoint
app.get('/', (req, res) => {
  res.json({
    status: 'online',
    message: '✅ Roblox Admin Panel API',
    endpoints: {
      sync: 'POST /api/sync - Sync data from Roblox',
      getData: 'GET /api/data - Get all data',
      updatePlayer: 'POST /api/player/update - Update player data',
      setVIP: 'POST /api/player/vip - Set VIP status',
      updateAdmin: 'POST /api/admin/update - Update admin list'
    },
    totalPlayers: gameData.players.length,
    lastUpdate: gameData.lastUpdate
  });
});

// 📥 Sync data dari Roblox
app.post('/api/sync', (req, res) => {
  try {
    const { players, timestamp, gameId } = req.body;
    
    if (!players || !Array.isArray(players)) {
      return res.status(400).json({ 
        success: false, 
        error: 'Invalid data format' 
      });
    }
    
    // Update players data
    players.forEach(newPlayer => {
      const existingIndex = gameData.players.findIndex(
        p => p.userId === newPlayer.userId
      );
      
      if (existingIndex >= 0) {
        // Update existing player
        gameData.players[existingIndex] = {
          ...gameData.players[existingIndex],
          ...newPlayer
        };
      } else {
        // Add new player
        gameData.players.push(newPlayer);
      }
    });
    
    gameData.lastUpdate = new Date().toISOString();
    
    console.log(`✅ Synced ${players.length} players from game ${gameId}`);
    
    res.json({
      success: true,
      message: 'Data synced successfully',
      playersUpdated: players.length,
      timestamp: gameData.lastUpdate
    });
    
  } catch (error) {
    console.error('❌ Sync error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// 📤 Get semua data
app.get('/api/data', (req, res) => {
  res.json({
    success: true,
    data: gameData,
    totalPlayers: gameData.players.length,
    totalVIPs: gameData.players.filter(p => p.isVIP).length,
    lastUpdate: gameData.lastUpdate
  });
});

// 🔄 Update player data (dari website)
app.post('/api/player/update', (req, res) => {
  try {
    const { userId, updates } = req.body;
    
    const playerIndex = gameData.players.findIndex(p => p.userId === userId);
    
    if (playerIndex >= 0) {
      gameData.players[playerIndex] = {
        ...gameData.players[playerIndex],
        ...updates
      };
      
      res.json({
        success: true,
        message: 'Player updated',
        player: gameData.players[playerIndex]
      });
    } else {
      res.status(404).json({
        success: false,
        error: 'Player not found'
      });
    }
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// 💎 Set VIP status
app.post('/api/player/vip', (req, res) => {
  try {
    const { userId, isVIP } = req.body;
    
    const playerIndex = gameData.players.findIndex(p => p.userId === userId);
    
    if (playerIndex >= 0) {
      gameData.players[playerIndex].isVIP = isVIP;
      
      res.json({
        success: true,
        message: 'VIP status updated',
        player: gameData.players[playerIndex]
      });
    } else {
      res.status(404).json({
        success: false,
        error: 'Player not found'
      });
    }
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// ⚡ Update admin list
app.post('/api/admin/update', (req, res) => {
  try {
    const { admins } = req.body;
    
    if (admins) {
      gameData.admins = admins;
      
      res.json({
        success: true,
        message: 'Admin list updated',
        admins: gameData.admins
      });
    } else {
      res.status(400).json({
        success: false,
        error: 'Invalid admin data'
      });
    }
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// 🗑️ Delete player
app.delete('/api/player/:userId', (req, res) => {
  try {
    const userId = parseInt(req.params.userId);
    const initialLength = gameData.players.length;
    
    gameData.players = gameData.players.filter(p => p.userId !== userId);
    
    if (gameData.players.length < initialLength) {
      res.json({
        success: true,
        message: 'Player deleted'
      });
    } else {
      res.status(404).json({
        success: false,
        error: 'Player not found'
      });
    }
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// 📊 Stats endpoint
app.get('/api/stats', (req, res) => {
  const totalSubmits = gameData.players.reduce((sum, p) => sum + (p.totalSubmit || 0), 0);
  const vipPlayers = gameData.players.filter(p => p.isVIP).length;
  const totalAdmins = Object.values(gameData.admins).flat().length;
  
  res.json({
    success: true,
    stats: {
      totalPlayers: gameData.players.length,
      totalVIPs: vipPlayers,
      totalAdmins: totalAdmins,
      totalSubmits: totalSubmits,
      lastUpdate: gameData.lastUpdate
    }
  });
});

// 🧹 Reset data (untuk testing - HAPUS di production!)
app.post('/api/reset', (req, res) => {
  gameData = {
    players: [],
    admins: { Developer: [], Streamer: [], Admin: [] },
    lastUpdate: null
  };
  
  res.json({
    success: true,
    message: 'Data reset successfully'
  });
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log('🚀 Server running on port ' + PORT);
  console.log('📡 API ready for Roblox sync!');
});