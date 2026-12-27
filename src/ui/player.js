/**
 * 通用步骤播放器：把"步骤序列"按速度回放。
 * 它不知道步骤的含义，只负责节奏、暂停、单步与进度。
 */

/** 速度滑块（1–100）→ 每步间隔毫秒数，指数映射。 */
export function speedToInterval(speed) {
  const s = Math.min(100, Math.max(1, Number(speed) || 50));
  return 200 * Math.pow(0.955, s - 1);
}

export function createPlayer({ onStep, onStateChange, onFinish } = {}) {
  let steps = [];
  let index = 0;
  let playing = false;
  let rafId = 0;
  let last = 0;
  let acc = 0;
  let interval = speedToInterval(50);
  let elapsed = 0;

  function snapshot() {
    return {
      index,
      total: steps.length,
      playing,
      done: steps.length > 0 && index >= steps.length,
      elapsed
    };
  }

  function emit() {
    if (onStateChange) onStateChange(snapshot());
  }

  function applyNext() {
    if (index >= steps.length) return false;
    const step = steps[index];
    if (onStep) onStep(step, index);
    index++;
    return true;
  }

  function stopLoop() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
  }

  function finish() {
    playing = false;
    stopLoop();
    emit();
    if (onFinish) onFinish(snapshot());
  }

  function frame(now) {
    if (!playing) return;
    const dt = Math.min(120, Math.max(0, now - last));
    last = now;
    elapsed += dt;
    acc += dt;
    let budget = Math.floor(acc / interval);
    if (budget < 1) {
      rafId = requestAnimationFrame(frame);
      return;
    }
    acc -= budget * interval;
    budget = Math.min(budget, 500);
    let applied = 0;
    while (applied < budget && index < steps.length) {
      applyNext();
      applied++;
    }
    emit();
    if (index >= steps.length) {
      finish();
      return;
    }
    rafId = requestAnimationFrame(frame);
  }

  return {
    load(nextSteps) {
      steps = Array.isArray(nextSteps) ? nextSteps : [];
      index = 0;
      elapsed = 0;
      acc = 0;
      playing = false;
      stopLoop();
      emit();
    },
    play() {
      if (playing) return;
      if (index >= steps.length) return;
      playing = true;
      last = performance.now();
      acc = 0;
      emit();
      rafId = requestAnimationFrame(frame);
    },
    pause() {
      if (!playing) return;
      playing = false;
      stopLoop();
      emit();
    },
    toggle() {
      if (playing) this.pause();
      else this.play();
    },
    stepOnce() {
      if (playing) this.pause();
      if (index >= steps.length) return false;
      applyNext();
      emit();
      if (index >= steps.length && onFinish) onFinish(snapshot());
      return true;
    },
    reset() {
      playing = false;
      stopLoop();
      index = 0;
      elapsed = 0;
      acc = 0;
      emit();
    },
    setSpeed(speed) {
      interval = speedToInterval(speed);
    },
    get state() {
      return snapshot();
    },
    destroy() {
      playing = false;
      stopLoop();
    }
  };
}
