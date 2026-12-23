document.addEventListener('DOMContentLoaded', () => {
  const timer = document.getElementById('timer');
  const startButton = document.getElementById('start');
  const stopButton = document.getElementById('stop');
  const resetButton = document.getElementById('reset');
  const celebration = document.getElementById('celebration');
  const musicToggle = document.getElementById('music-toggle');
  const musicIcon = musicToggle.querySelector('i');
  const lofiMusic = document.getElementById('lofi-music');
  
  let countdown;
  let durationSeconds = 25 * 60;            // The time Reset goes back to
  let remainingMs = durationSeconds * 1000; // Time left on the timer
  let endTime = 0;                          // Clock time when the timer finishes
  let isRunning = false;
  let musicInitiated = false;
  let musicStarting = false;

  // Set volume to 45%
  lofiMusic.volume = 0.45;

  // Start music on first user interaction with the page
  function initiateMusic() {
    if (!musicInitiated && !musicStarting) {
      musicStarting = true;
      lofiMusic.play()
        .then(() => {
          musicInitiated = true;
          // Stop listening only once music has really started, so a failed try can be repeated
          document.removeEventListener('click', pageClickHandler);
          
          // Add a small notification that music started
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
          
          // Remove notification after 3 seconds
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

  // Function to handle page clicks
  function pageClickHandler(event) {
    // Don't initiate music if the click is directly on the music toggle button
    // or if the click is on the timer element
    if (!event.target.closest('#music-toggle') && !event.target.closest('#timer')) {
      initiateMusic();
    }
  }

  // Add click event to the entire page
  document.addEventListener('click', pageClickHandler);
  
  // Make timer editable on double click - Use separate inputs for minutes and seconds
  timer.addEventListener('dblclick', function(event) {
    event.stopPropagation(); // Prevent page click from triggering
    
    if (isRunning) return;
    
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
    
    // Swap the timer for the inputs
    timer.classList.add('hidden');
    timer.after(inputContainer);
    minutesInput.focus();
    minutesInput.select();
    
    // Removing the inputs also fires focusout, so make sure we only submit once
    let submitted = false;
    
    function submitTimerEdit() {
      if (submitted) return;
      submitted = true;
      
      const newMinutes = Math.max(0, parseInt(minutesInput.value) || 0);
      const newSeconds = Math.min(59, Math.max(0, parseInt(secondsInput.value) || 0));
      const newTotal = newMinutes * 60 + newSeconds;
      
      // Ignore 0:00 and keep the time that was there before.
      // If nothing changed, leave the Reset time alone too.
      if (newTotal > 0 && newTotal !== secondsLeft) {
        durationSeconds = newTotal;
        remainingMs = newTotal * 1000;
        celebration.classList.add('hidden');
      }
      
      inputContainer.remove();
      timer.classList.remove('hidden');
      updateTimerDisplay();
    }
    
    minutesInput.addEventListener('keydown', function(e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        secondsInput.focus();
        secondsInput.select();
      }
    });
    
    secondsInput.addEventListener('keydown', function(e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        submitTimerEdit();
      }
    });
    
    // Submit when focus leaves both inputs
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
  }

  // Work out the time left from the clock, so slow or paused tabs can't lose time
  function tick() {
    if (!isRunning) return;
    
    remainingMs = Math.max(0, endTime - Date.now());
    updateTimerDisplay();
    
    if (remainingMs === 0) {
      clearInterval(countdown);
      isRunning = false;
      celebration.classList.remove('hidden');
    }
  }

  function startTimer() {
    if (isRunning) return;
    
    // Starting from 0:00 begins a new round
    if (remainingMs <= 0) {
      remainingMs = durationSeconds * 1000;
    }
    
    isRunning = true;
    celebration.classList.add('hidden');
    endTime = Date.now() + remainingMs;
    updateTimerDisplay();
    countdown = setInterval(tick, 250);
  }

  function stopTimer() {
    tick(); // Save the exact time left
    clearInterval(countdown);
    isRunning = false;
  }

  function resetTimer() {
    clearInterval(countdown);
    isRunning = false;
    remainingMs = durationSeconds * 1000;
    updateTimerDisplay();
    celebration.classList.add('hidden');
  }

  // Keep the music button in step with what the audio is really doing
  function updateMusicButton() {
    const playing = !lofiMusic.paused;
    musicIcon.className = playing ? 'fas fa-volume-up' : 'fas fa-volume-mute';
    musicToggle.classList.toggle('playing', playing);
  }

  // Function to toggle music play/pause
  function toggleMusic(event) {
    event.stopPropagation(); // Prevent the page click from triggering
    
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

  // Event listeners
  startButton.addEventListener('click', startTimer);
  stopButton.addEventListener('click', stopTimer);
  resetButton.addEventListener('click', resetTimer);
  musicToggle.addEventListener('click', toggleMusic);
  lofiMusic.addEventListener('play', updateMusicButton);
  lofiMusic.addEventListener('pause', updateMusicButton);
  document.addEventListener('visibilitychange', tick); // Catch up as soon as the tab is back

  // Initial display
  updateTimerDisplay();
});
