import React, { useEffect, useCallback } from 'react';
import { db } from '../firebase';
import { doc, onSnapshot, updateDoc } from 'firebase/firestore';
import Player from './Player';
import Card from './Card';
import { makeBotBid, chooseBotTrump, playBotCard } from '../bot';

// --- Game Logic Helpers ---
const SUITS = ['♠', '♥', '♣', '♦'];
const VALUES = ['J', '9', 'A', '10', 'K', 'Q', '8', '7'];
const POINTS = { 'J': 3, '9': 2, 'A': 1, '10': 1, 'K': 0, 'Q': 0, '8': 0, '7': 0 };
const BOT_NAMES = ["Vector", "Glitch", "Domino", "Rogue", "Cypher", "Jolt", "Hex", "Blaze"];

const createDeck = () => SUITS.flatMap(suit => VALUES.map(value => ({ suit, value, points: POINTS[value] })));

const shuffleDeck = (deck) => {
    for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
};

const GameBoard = ({ game, user, roomId, setRoomId }) => {

  // --- Bot "Thinking" Hook ---
  useEffect(() => {
    if (game?.gameState) {
        const { turnIndex, phase, players } = game.gameState;
        if (turnIndex === -1) return; // Game is paused
        
        const currentPlayer = players[turnIndex];

        if (currentPlayer?.isBot && (phase === 'bidding' || phase === 'playing' || phase === 'choose_trump')) {
            const timer = setTimeout(() => {
                if (phase === 'bidding') {
                    const bid = makeBotBid(currentPlayer, game.gameState);
                    handleBid(bid);
                } else if (phase === 'choose_trump') {
                    const suit = chooseBotTrump(currentPlayer);
                    handleChooseTrumpSuit(suit);
                } else if (phase === 'playing') {
                    const action = playBotCard(currentPlayer, game.gameState);
                    if (action === 'reveal_trump') {
                        handleRevealTrump(true); // Pass a flag to indicate it's a bot action
                    } else {
                        handlePlayCard(action);
                    }
                }
            }, 2000);

            return () => clearTimeout(timer);
        }
    }
  }, [game?.gameState?.turnIndex, game?.gameState?.phase]);


  // --- Game Initialization for a New Round ---
  const initializeRound = useCallback(async (currentDealerIndex) => {
    try {
        let deck, hands, pointCheckPassed = false;
        while (!pointCheckPassed) {
            deck = shuffleDeck(createDeck());
            hands = [[], [], [], []];
            for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) hands[j].push(deck.pop());
            if (hands[0].reduce((sum, c) => sum + c.points, 0) !== 0) {
                pointCheckPassed = true;
            } else {
                console.log("First player was dealt a zero-point hand. Reshuffling...");
            }
        }

        const roomRef = doc(db, 'rooms', roomId);
        await updateDoc(roomRef, {
            status: 'bidding',
            gameState: {
                players: game.players.map((p, i) => ({ ...p, hand: hands[i], points: 0, hasPassed: false })),
                deck: deck,
                dealerIndex: currentDealerIndex,
                turnIndex: (currentDealerIndex + 1) % 4,
                bids: [],
                highestBid: { bid: 15, playerIndex: 0 },
                bidderRoles: { first: null, second: null },
                phase: 'bidding',
                currentTrick: [],
                tricksWon: [0,0,0,0],
                revealerIndex: null,
                marriageBonus: 0,
            }
        });
    } catch(err) {
        console.error("Error initializing round:", err);
    }
  }, [roomId, game.players]);

  // --- Effect to Start the First Game ---
  useEffect(() => {
    if (game && game.status === 'waiting') {
      const isRoomFull = game.players.every(p => !p.isDummy || p.isBot);
      if (isRoomFull && user && game.players[0].uid === user.uid) {
        // Game start is now manual via the button
      }
    }
  }, [game, user, initializeRound]);

  // --- Bot and Bidding Logic ---
  const addBot = async () => {
    if (!game) return;

    const roomRef = doc(db, 'rooms', roomId);
    const { players } = game;
    const dummyIndex = players.findIndex(p => p.isDummy && !p.isBot);

    if (dummyIndex === -1) {
        console.error("Room is full, cannot add a bot.");
        return;
    }

    const usedNames = players.map(p => p.name);
    const availableNames = BOT_NAMES.filter(name => !usedNames.includes(name));
    if (availableNames.length === 0) {
        console.error("No more unique bot names available.");
        return;
    }
    const botName = availableNames[Math.floor(Math.random() * availableNames.length)];
    const botAvatar = `https://api.dicebear.com/8.x/pixel-art/svg?seed=${encodeURIComponent(botName)}`;

    const newPlayers = [...players];
    newPlayers[dummyIndex] = {
        uid: `bot_${botName.toLowerCase()}`,
        name: botName,
        isDummy: true,
        isBot: true,
        avatarUrl: botAvatar
    };

    await updateDoc(roomRef, { players: newPlayers });
  };

  const kickBot = async (botUid) => {
    if (!game) return;
    const roomRef = doc(db, 'rooms', roomId);
    const { players } = game;

    const botIndex = players.findIndex(p => p.uid === botUid);

    if (botIndex !== -1) {
        const newPlayers = [...players];
        newPlayers[botIndex] = { uid: `dummy${botIndex}`, name: 'Waiting...', isDummy: true };
        await updateDoc(roomRef, { players: newPlayers });
    }
  };

  const handleLeaveRoom = async () => {
    if (!game) return;
    const roomRef = doc(db, 'rooms', roomId);
    const { players } = game;
    const playerIndex = players.findIndex(p => p.uid === user.uid);

    if (playerIndex !== -1) {
        const newPlayers = [...players];
        newPlayers[playerIndex] = { uid: `dummy${playerIndex}`, name: 'Waiting...', isDummy: true };
        try {
            await updateDoc(roomRef, { players: newPlayers });
        } catch (err) {
            console.error("Error leaving room:", err);
        }
    }
    setRoomId(null); // Go back to room manager
  };

  const handleStartGame = () => {
    if (user.uid === game.players[0].uid) {
        const roomRef = doc(db, 'rooms', roomId);
        const newPlayers = [...game.players];
        let changed = false;
        newPlayers.forEach((p, index) => {
            if (p.isDummy && !p.isBot) {
                const usedNames = newPlayers.map(pl => pl.name);
                const availableNames = BOT_NAMES.filter(name => !usedNames.includes(name));
                const botName = availableNames.length > 0 ? availableNames[Math.floor(Math.random() * availableNames.length)] : `Bot${index}`;
                const botAvatar = `https://api.dicebear.com/8.x/pixel-art/svg?seed=${encodeURIComponent(botName)}`;
                newPlayers[index] = { uid: `bot_${botName.toLowerCase()}`, name: botName, isDummy: true, isBot: true, avatarUrl: botAvatar };
                changed = true;
            }
        });

        if (changed) {
            updateDoc(roomRef, { players: newPlayers }).then(() => {
                // The useEffect will catch the player update and trigger initializeRound
            });
        } else {
            initializeRound(0);
        }
    }
  };

  const handleBid = async (amount) => {
    const { turnIndex, players, bidderRoles } = game.gameState;
    const roomRef = doc(db, 'rooms', roomId);
    let newGameState = { ...game.gameState };

    if (amount === 'pass') {
      newGameState.players[turnIndex].hasPassed = true;
      newGameState.bids.push({ playerIndex: turnIndex, bid: 'pass' });
      
      if (turnIndex === bidderRoles.first) {
        newGameState.bidderRoles.first = bidderRoles.second;
        newGameState.bidderRoles.second = null;
      }
      else if (turnIndex === bidderRoles.second) {
        newGameState.bidderRoles.second = null;
      }

    } else {
      newGameState.highestBid = { playerIndex: turnIndex, bid: amount };
      newGameState.bids.push({ playerIndex: turnIndex, bid: amount });

      if (bidderRoles.first === null) {
        newGameState.bidderRoles.first = turnIndex;
      } else if (bidderRoles.second === null && bidderRoles.first !== turnIndex) {
        newGameState.bidderRoles.second = turnIndex;
      }
    }

    const activePlayers = newGameState.players.filter(p => !p.hasPassed);
    if (activePlayers.length <= 1) {
      newGameState.phase = 'choose_trump';
      newGameState.turnIndex = newGameState.highestBid.playerIndex;
    } else {
      if (newGameState.bidderRoles.second !== null && turnIndex === newGameState.bidderRoles.second) {
        newGameState.turnIndex = newGameState.bidderRoles.first;
      } else {
        let nextIndex = (turnIndex + 1) % 4;
        while (newGameState.players[nextIndex].hasPassed) {
          nextIndex = (nextIndex + 1) % 4;
        }
        newGameState.turnIndex = nextIndex;
      }
    }
    
    await updateDoc(roomRef, { gameState: newGameState });
  };

  const handleCall = async () => {
    const { turnIndex, highestBid, bidderRoles } = game.gameState;
    const roomRef = doc(db, 'rooms', roomId);
    let newGameState = { ...game.gameState };

    newGameState.highestBid = { playerIndex: turnIndex, bid: highestBid.bid };
    newGameState.bids.push({ playerIndex: turnIndex, bid: `call (${highestBid.bid})` });
    newGameState.turnIndex = bidderRoles.second;

    await updateDoc(roomRef, { gameState: newGameState });
  };

  const handleChooseTrumpSuit = async (suit) => {
    const { players, deck, dealerIndex } = game.gameState;
    const roomRef = doc(db, 'rooms', roomId);
    let newGameState = { ...game.gameState };

    newGameState.trumpSuit = suit;
    newGameState.trumpRevealed = false;
    
    const remainingDeck = [...deck];
    const newHands = newGameState.players.map(p => [...p.hand]);
    for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 4; j++) {
            if (remainingDeck.length > 0) {
                newHands[j].push(remainingDeck.pop());
            }
        }
    }

    newGameState.players.forEach((player, index) => {
        player.hand = newHands[index];
    });
    newGameState.deck = [];

    newGameState.phase = 'playing';
    newGameState.turnIndex = (dealerIndex + 1) % 4;

    await updateDoc(roomRef, { gameState: newGameState });
  };

  const handleRevealTrump = async (isBotAction = false) => {
    const { players, trumpSuit, highestBid, turnIndex } = game.gameState;
    const revealer = isBotAction ? turnIndex : players.findIndex(p => p.uid === user.uid);
    let marriageBonus = 0;

    for (let i = 0; i < players.length; i++) {
        const player = players[i];
        const hasKing = player.hand.some(c => c.suit === trumpSuit && c.value === 'K');
        const hasQueen = player.hand.some(c => c.suit === trumpSuit && c.value === 'Q');

        if (hasKing && hasQueen) {
            const bidderIndex = highestBid.playerIndex;
            const biddingTeamIs1 = bidderIndex === 0 || bidderIndex === 2;
            const marriageHolderTeamIs1 = i === 0 || i === 2;

            if (biddingTeamIs1 === marriageHolderTeamIs1) {
                marriageBonus = -4;
            } else {
                marriageBonus = 4;
            }
            break;
        }
    }

    await updateDoc(doc(db, 'rooms', roomId), { 
        'gameState.trumpRevealed': true,
        'gameState.revealerIndex': revealer,
        'gameState.marriageBonus': marriageBonus,
    });
  };

  const handlePlayCard = async (card) => {
    const { turnIndex, players, currentTrick, trumpSuit, revealerIndex } = game.gameState;
    const myPlayerIndex = players.findIndex(p => p.uid === user.uid);
    const roomRef = doc(db, 'rooms', roomId);
    
    if (turnIndex !== myPlayerIndex && !players[turnIndex].isBot) return;
    if (game.gameState.phase !== 'playing') return;

    const currentHand = players[turnIndex].hand;
    const leadSuit = currentTrick.length > 0 ? currentTrick[0].card.suit : null;

    if (revealerIndex === turnIndex && card.suit !== trumpSuit && currentHand.some(c => c.suit === trumpSuit)) {
        if (!players[turnIndex].isBot) alert("You just revealed the trump. You must play a trump card.");
        return;
    }
    if (leadSuit && card.suit !== leadSuit && currentHand.some(c => c.suit === leadSuit)) {
        if (!players[turnIndex].isBot) alert("You must follow suit!");
        return;
    }
    
    let newGameState = { ...game.gameState };
    if (revealerIndex !== null) {
        newGameState.revealerIndex = null;
    }

    newGameState.players[turnIndex].hand = currentHand.filter(c => !(c.suit === card.suit && c.value === card.value));
    newGameState.currentTrick = [...currentTrick, { playerIndex: turnIndex, card }];

    if (newGameState.currentTrick.length < 4) {
        newGameState.turnIndex = (turnIndex + 1) % 4;
        await updateDoc(roomRef, { gameState: newGameState });
    } 
    else {
        newGameState.turnIndex = -1;
        await updateDoc(roomRef, { gameState: newGameState });

        setTimeout(async () => {
            let finalGameState = { ...newGameState };
            
            let winningPlay = finalGameState.currentTrick[0];
            for (let i = 1; i < 4; i++) {
                const play = finalGameState.currentTrick[i];
                const isPlayTrump = play.card.suit === finalGameState.trumpSuit && finalGameState.trumpRevealed;
                const isWinningPlayTrump = winningPlay.card.suit === finalGameState.trumpSuit && finalGameState.trumpRevealed;

                if (isPlayTrump && !isWinningPlayTrump) {
                    winningPlay = play;
                } else if (play.card.suit === winningPlay.card.suit) {
                    if (VALUES.indexOf(play.card.value) < VALUES.indexOf(winningPlay.card.value)) {
                        winningPlay = play;
                    }
                }
            }

            const winnerIndex = winningPlay.playerIndex;
            const trickPoints = finalGameState.currentTrick.reduce((sum, p) => sum + p.card.points, 0);
            
            finalGameState.players[winnerIndex].points += trickPoints;
            finalGameState.tricksWon[winnerIndex]++;
            finalGameState.currentTrick = [];
            finalGameState.turnIndex = winnerIndex;

            const totalTricksPlayed = finalGameState.tricksWon.reduce((a, b) => a + b, 0);
            if (totalTricksPlayed === 8) {
                finalGameState.phase = 'round_over';
                const { highestBid, marriageBonus } = finalGameState;
                const bidderIndex = highestBid.playerIndex;
                const biddingTeamIs1 = bidderIndex === 0 || bidderIndex === 2;
                
                const team1Points = finalGameState.players[0].points + finalGameState.players[2].points;
                const team2Points = finalGameState.players[1].points + finalGameState.players[3].points;

                const biddingTeamPoints = biddingTeamIs1 ? team1Points : team2Points;
                
                const targetScore = Math.max(16, Math.min(28, highestBid.bid + marriageBonus));
                
                let scoreChange = 0;
                if (biddingTeamPoints >= targetScore) {
                    scoreChange = biddingTeamPoints === 28 ? 2 : 1;
                } else {
                    scoreChange = -1;
                }

                const currentScore = game.score || { team1: 0, team2: 0 };
                const newScore = { ...currentScore };

                if (biddingTeamIs1) {
                    newScore.team1 += scoreChange;
                } else {
                    newScore.team2 += scoreChange;
                }
                
                if (newScore.team1 >= 6 || newScore.team2 <= -6) finalGameState.phase = 'match_over';
                if (newScore.team2 >= 6 || newScore.team1 <= -6) finalGameState.phase = 'match_over';

                await updateDoc(roomRef, { gameState: finalGameState, score: newScore });
                return;
            }
            
            await updateDoc(roomRef, { gameState: finalGameState });
        }, 2000);
    }
  };

  const startNewRound = async () => {
    const nextDealerIndex = (game.gameState.dealerIndex + 1) % 4;
    await initializeRound(nextDealerIndex);
  };

  // --- Render Logic ---
  const playersToRender = game.gameState?.players || game.players;
  const myPlayerIndex = playersToRender.findIndex(p => p.uid === user.uid);
  const myPlayer = playersToRender[myPlayerIndex];
  
  const getPlayerPosition = (playerIndex) => {
    const diff = (playerIndex - myPlayerIndex + 4) % 4;
    switch (diff) {
      case 0: return 'bottom';
      case 1: return 'right';
      case 2: return 'top';
      case 3: return 'left';
      default: return 'bottom';
    }
  };

  const isMyTurn = game.gameState && game.gameState.turnIndex === myPlayerIndex;
  const isHost = user.uid === game.players[0].uid;
  const canCall = isMyTurn && game.gameState.bidderRoles.first === myPlayerIndex && game.gameState.bidderRoles.second !== null && game.gameState.highestBid.playerIndex !== myPlayerIndex;
  
  const leadSuit = game.gameState?.currentTrick?.length > 0 ? game.gameState.currentTrick[0].card.suit : null;
  const iAmOutOfSuit = leadSuit && !myPlayer?.hand.some(c => c.suit === leadSuit);
  const canShowTrumpButton = isMyTurn && game.gameState?.phase === 'playing' && !game.gameState?.trumpRevealed && iAmOutOfSuit;
  const canStartGame = isHost && game.players.filter(p => !p.isDummy || p.isBot).length > 1;

  return (
    <div className="w-full h-full bg-gray-900 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-gray-800 to-gray-900">
        <div className="absolute w-3/4 h-3/4 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-green-900/50 border-4 border-green-700/50"></div>
      </div>

      {playersToRender.map((playerData, index) => (
        <Player
          key={playerData.uid}
          player={playerData}
          position={getPlayerPosition(index)}
          isMyHand={playerData.uid === user.uid}
          isMyTurn={game.gameState?.turnIndex === index}
          gamePhase={game.gameState?.phase}
          onCardClick={handlePlayCard}
          isHost={isHost}
          kickBot={kickBot}
        />
      ))}
      
      <div className="absolute top-4 left-4 flex flex-col gap-2 z-20">
        <button onClick={handleLeaveRoom} className="px-4 py-2 bg-gray-800/70 text-white font-semibold rounded-lg shadow-lg hover:bg-gray-700 transition-colors text-base md:text-lg">
          Leave Room
        </button>
        {game.status === 'waiting' && isHost && (
            <button onClick={addBot} className="px-4 py-2 bg-purple-800/70 text-white font-semibold rounded-lg shadow-lg hover:bg-purple-700 transition-colors text-base md:text-lg">
                Add Bot
            </button>
        )}
        {game.status === 'waiting' && canStartGame && (
            <button onClick={handleStartGame} className="px-4 py-2 bg-green-600/70 text-white font-semibold rounded-lg shadow-lg hover:bg-green-500 transition-colors text-base md:text-lg">
                Start Game
            </button>
        )}
      </div>

      <div className="absolute top-4 right-4 bg-black/50 p-4 rounded-lg border border-gray-500 text-white z-20 w-64 md:w-72">
        {game.score && (
          <>
            <h4 className="font-bold text-lg md:text-xl border-b border-gray-600 pb-2 mb-2 text-cyan-300">SCORECARD</h4>
            <div className="text-sm md:text-base space-y-2 mb-3">
              <p>Team 1 ({playersToRender[0].name} & {playersToRender[2].name}): <span className="font-bold text-yellow-300">{game.score.team1}</span></p>
              <p>Team 2 ({playersToRender[1].name} & {playersToRender[3].name}): <span className="font-bold text-yellow-300">{game.score.team2}</span></p>
            </div>
          </>
        )}
        
        {game.status === 'waiting' ? (
          <>
            <h4 className="font-bold text-lg md:text-xl border-b border-gray-600 pb-2 mb-2 text-cyan-300">WAITING FOR PLAYERS</h4>
            <p className="text-sm md:text-base">Room ID: <span className="font-bold text-yellow-300 font-mono">{roomId}</span></p>
          </>
        ) : game.gameState && (
          <>
            <h4 className="font-bold text-lg md:text-xl border-b border-gray-600 pb-2 mb-2 text-cyan-300">
              {game.gameState.phase.replace(/_/g, ' ').toUpperCase()}
            </h4>
            <div className="text-sm md:text-base space-y-2">
              <p>Turn: <span className="font-bold text-yellow-300">{playersToRender[game.gameState.turnIndex]?.name || '...'}</span></p>
              {game.gameState.highestBid.bid > 15 && (
                <p>Highest Bid: <span className="font-bold">{game.gameState.highestBid.bid} by {playersToRender[game.gameState.highestBid.playerIndex]?.name}</span></p>
              )}
              {game.gameState.marriageBonus !== 0 && (
                  <p>Adjusted Bid: <span className="font-bold text-orange-400">{Math.max(16, Math.min(28, game.gameState.highestBid.bid + game.gameState.marriageBonus))} (Marriage)</span></p>
              )}
              {game.gameState.trumpRevealed && (
                <p>Trump: <span className={`font-bold ${game.gameState.trumpSuit === '♥' || game.gameState.trumpSuit === '♦' ? 'text-red-400' : 'text-cyan-400'}`}>{game.gameState.trumpSuit}</span></p>
              )}
            </div>
            
            {game.gameState.phase === 'bidding' && isMyTurn && !myPlayer.hasPassed && (
              <div className="mt-4 pt-3 border-t border-gray-600">
                <div className="flex flex-wrap justify-center gap-2">
                  {[...Array(28 - game.gameState.highestBid.bid).keys()].map(i => {
                      const bidValue = game.gameState.highestBid.bid + i + 1;
                      return (
                        <button key={bidValue} onClick={() => handleBid(bidValue)} className="px-3 py-1 text-sm bg-blue-600 rounded hover:bg-blue-500">{bidValue}</button>
                      )
                  })}
                </div>
                <div className="flex justify-center gap-2 mt-3">
                  {canCall && <button onClick={handleCall} className="px-4 py-2 bg-yellow-600 rounded font-bold hover:bg-yellow-500 text-base">CALL</button>}
                  <button onClick={() => handleBid('pass')} className="px-4 py-2 bg-red-700 rounded font-bold hover:bg-red-600 text-base">PASS</button>
                </div>
              </div>
            )}
            {game.gameState.phase === 'choose_trump' && isMyTurn && (
                <div className="mt-4 pt-3 border-t border-gray-600">
                    <h4 className="text-base font-bold text-white mb-2">Choose Trump Suit</h4>
                    <div className="flex justify-center gap-2">
                        {SUITS.map(suit => (
                            <button key={suit} onClick={() => handleChooseTrumpSuit(suit)} className="w-12 h-12 rounded-full text-3xl font-bold bg-gray-700 hover:bg-gray-600">
                                <span className={suit === '♥' || suit === '♦' ? 'text-red-500' : 'text-white'}>{suit}</span>
                            </button>
                        ))}
                    </div>
                </div>
            )}
            {canShowTrumpButton && (
                <div className="mt-4 pt-3 border-t border-gray-600">
                    <button onClick={() => handleRevealTrump()} className="w-full px-4 py-2 bg-teal-600 rounded font-bold hover:bg-teal-500 text-base">SHOW TRUMP</button>
                </div>
            )}
          </>
        )}
      </div>

      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
        {game.gameState?.phase === 'playing' ? (
          <div className="w-32 h-32 rounded-full bg-black/20 border-2 border-green-600/50 flex items-center justify-center">
            {game.gameState.currentTrick.map(({playerIndex, card}) => {
                const position = getPlayerPosition(playerIndex);
                let transform = '';
                switch(position) {
                    case 'bottom': transform = 'translateY(60px)'; break;
                    case 'top': transform = 'translateY(-60px) rotate(180deg)'; break;
                    case 'left': transform = 'translateX(-60px) rotate(-90deg)'; break;
                    case 'right': transform = 'translateX(60px) rotate(90deg)'; break;
                    default: break;
                }
                return (
                    <div key={playerIndex} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 transition-all duration-300" style={{ transform }}>
                        <Card card={card} />
                    </div>
                )
            })}
          </div>
        ) : (
          (game.gameState?.phase === 'round_over' || game.gameState?.phase === 'match_over') && (
            <div className="bg-black/70 p-6 rounded-lg text-center text-white border-2 border-cyan-400 w-full max-w-md">
              <h3 className="text-xl md:text-2xl font-bold mb-4">{game.gameState.phase === 'match_over' ? "Match Over!" : "Round Over!"}</h3>
              <div className="space-y-2 text-base md:text-lg">
                <p>
                  {playersToRender[0].name} & {playersToRender[2].name}: 
                  <span className="font-bold text-yellow-300 ml-2">{playersToRender[0].points + playersToRender[2].points} points</span>
                </p>
                <p>
                  {playersToRender[1].name} & {playersToRender[3].name}: 
                  <span className="font-bold text-yellow-300 ml-2">{playersToRender[1].points + playersToRender[3].points} points</span>
                </p>
              </div>
              {user.uid === game.players[0].uid && game.gameState.phase !== 'match_over' && (
                <button onClick={startNewRound} className="mt-6 px-6 py-2 bg-green-600 rounded font-bold hover:bg-green-500 text-base md:text-lg">Next Round</button>
              )}
            </div>
          )
        )}
      </div>
    </div>
  );
};

export default GameBoard;
