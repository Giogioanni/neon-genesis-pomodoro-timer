document.addEventListener('DOMContentLoaded', () => {
  const timer = document.getElementById('timer');
  const startButton = document.getElementById('start');
  const stopButton = document.getElementById('stop');
  const resetButton = document.getElementById('reset');
  const skipButton = document.getElementById('skip');
  const phaseLabel = document.getElementById('phase');
  const celebration = document.getElementById('celebration');
  const musicToggle = document.getElementById('music-toggle');
  const musicIcon = musicToggle.querySelector('i');
  const volumeSlider = document.getElementById('volume');
  const lofiMusic = document.getElementById('lofi-music');
  
  let countdown;
  const ROUNDS = 4;
  const phases = {
    focus:      { label: 'Focus',       seconds: 25 * 60, message: "🎉 Time's Up! Take a Break! 🎉" },
    shortBreak: { label: 'Short Break', seconds: 5 * 60,  message: "Break's over! Back to work!" },
    longBreak:  { label: 'Long Break',  seconds: 15 * 60, message: "Break's over! Back to work!" }
  };
  let phase = 'focus';
  let round = 1;
  let audioContext;

  let remainingMs = phases[phase].seconds * 1000;
  let endTime = 0;
  let isRunning = false;
  let musicInitiated = false;
  let musicStarting = false;

  function updateVolume() {
    lofiMusic.volume = volumeSlider.value / 100;
    volumeSlider.style.setProperty('--fill', `${volumeSlider.value}%`);
  }

  updateVolume();
  volumeSlider.addEventListener('input', updateVolume);

  function initiateMusic() {
    if (!musicInitiated && !musicStarting) {
      musicStarting = true;
      lofiMusic.play()
        .then(() => {
          musicInitiated = true;
          document.removeEventListener('click', pageClickHandler);
          
          const notification = document.createElement('div');
          notification.textContent = 'Music playing ♫';
          notification.style.position = 'fixed';
          notification.style.bottom = '35px'; 
          notification.style.right = '20px';
          notification.style.color = 'white'; 
          notification.style.padding = '10px';
          notification.style.borderRadius = '5px';
          notification.style.zIndex = '1000';
          notification.style.transition = 'opacity 0.5s ease';
          notification.style.textShadow = '0 0 5px #7e74ad, 0 0 10px #fff'; 
          
          document.body.appendChild(notification);
          
          setTimeout(() => {
            notification.style.opacity = '0';
            setTimeout(() => {
              document.body.removeChild(notification);
            }, 500);
          }, 3000);
        })
        .catch(error => {
          console.error('Error playing audio:', error);
        })
        .finally(() => {
          musicStarting = false;
        });
    }
  }

  function pageClickHandler(event) {
    if (!event.target.closest('#music-toggle') && !event.target.closest('#timer, .timer-edit')) {
      initiateMusic();
    }
  }

  document.addEventListener('click', pageClickHandler);
  
  timer.addEventListener('click', function() {
    if (isRunning) stopTimer();
    if (timer.classList.contains('hidden')) return;
    
    const secondsLeft = getSecondsLeft();
    
    const inputContainer = document.createElement('div');
    inputContainer.className = 'timer-edit';
    
    const minutesInput = document.createElement('input');
    minutesInput.type = 'number';
    minutesInput.min = '0';
    minutesInput.value = Math.floor(secondsLeft / 60);
    
    const colonSpan = document.createElement('span');
    colonSpan.textContent = ':';
    
    const secondsInput = document.createElement('input');
    secondsInput.type = 'number';
    secondsInput.min = '0';
    secondsInput.max = '59';
    secondsInput.value = (secondsLeft % 60).toString().padStart(2, '0');
    
    inputContainer.append(minutesInput, colonSpan, secondsInput);
    
    timer.classList.add('hidden');
    timer.after(inputContainer);
    minutesInput.focus();
    minutesInput.select();
    
    let submitted = false;
    
    function submitTimerEdit() {
      if (submitted) return;
      submitted = true;
      
      const newMinutes = Math.max(0, parseInt(minutesInput.value) || 0);
      const newSeconds = Math.min(59, Math.max(0, parseInt(secondsInput.value) || 0));
      const newTotal = newMinutes * 60 + newSeconds;
      
      if (newTotal > 0 && newTotal !== secondsLeft) {
        phases[phase].seconds = newTotal;
        remainingMs = newTotal * 1000;
        celebration.classList.add('hidden');
      }
      
      inputContainer.remove();
      timer.classList.remove('hidden');
      updateTimerDisplay();
    }
    
    inputContainer.addEventListener('keydown', function(e) {
      if (e.key === 'Enter') submitTimerEdit();
    });
    
    inputContainer.addEventListener('mousedown', function(e) {
      if (e.target.tagName !== 'INPUT') e.preventDefault();
    });
    
    inputContainer.addEventListener('focusout', function(e) {
      if (!inputContainer.contains(e.relatedTarget)) {
        submitTimerEdit();
      }
    });
  });

  function getSecondsLeft() {
    return Math.ceil(remainingMs / 1000);
  }

  function updateTimerDisplay() {
    const secondsLeft = getSecondsLeft();
    const minutes = Math.floor(secondsLeft / 60);
    const seconds = secondsLeft % 60;
    timer.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
    phaseLabel.textContent = `${phases[phase].label} - Round ${round} of ${ROUNDS}`;
  }

  function tick() {
    if (!isRunning) return;
    
    remainingMs = Math.max(0, endTime - Date.now());
    updateTimerDisplay();
    
    if (remainingMs === 0) {
      celebration.textContent = phases[phase].message;
      playChime();
      goToNextPhase();
      celebration.classList.remove('hidden');
    }
  }

  function goToNextPhase() {
    if (phase === 'focus') {
      phase = round === ROUNDS ? 'longBreak' : 'shortBreak';
    } else {
      round = phase === 'longBreak' ? 1 : round + 1;
      phase = 'focus';
    }
    
    resetTimer();
  }

  function playChime() {
    const notes = [523, 659, 784];
    
    notes.forEach((pitch, i) => {
      const startAt = audioContext.currentTime + i * 0.25;
      const oscillator = audioContext.createOscillator();
      const volume = audioContext.createGain();
      
      oscillator.frequency.value = pitch;
      volume.gain.setValueAtTime(0.4, startAt);
      volume.gain.exponentialRampToValueAtTime(0.001, startAt + 1);
      
      oscillator.connect(volume);
      volume.connect(audioContext.destination);
      oscillator.start(startAt);
      oscillator.stop(startAt + 1);
    });
  }

  function startTimer() {
    if (isRunning) return;
    
    // Browsers only allow sound after a click
    audioContext = audioContext || new AudioContext();
    audioContext.resume();
    
    isRunning = true;
    celebration.classList.add('hidden');
    endTime = Date.now() + remainingMs;
    updateTimerDisplay();
    countdown = setInterval(tick, 250);
  }

  function stopTimer() {
    tick();
    clearInterval(countdown);
    isRunning = false;
  }

  function resetTimer() {
    clearInterval(countdown);
    isRunning = false;
    remainingMs = phases[phase].seconds * 1000;
    updateTimerDisplay();
    celebration.classList.add('hidden');
  }

  function updateMusicButton() {
    const playing = !lofiMusic.paused;
    musicIcon.className = playing ? 'fas fa-volume-up' : 'fas fa-volume-mute';
    musicToggle.classList.toggle('playing', playing);
  }

  function toggleMusic(event) {
    event.stopPropagation();
    
    if (lofiMusic.paused) {
      lofiMusic.play()
        .then(() => {
          musicInitiated = true;
        })
        .catch(error => {
          console.error('Error playing audio:', error);
        });
    } else {
      lofiMusic.pause();
    }
  }

  startButton.addEventListener('click', startTimer);
  stopButton.addEventListener('click', stopTimer);
  resetButton.addEventListener('click', resetTimer);
  skipButton.addEventListener('click', goToNextPhase);
  musicToggle.addEventListener('click', toggleMusic);
  lofiMusic.addEventListener('play', updateMusicButton);
  lofiMusic.addEventListener('pause', updateMusicButton);
  document.addEventListener('visibilitychange', tick);

  updateTimerDisplay();
});
