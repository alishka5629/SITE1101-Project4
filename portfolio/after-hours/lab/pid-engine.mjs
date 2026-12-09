/**
 * Discrete-time Embedded PID Controller + 2nd-order electromechanical plant simulation.
 * Simulates setpoint tracking, actuator PWM saturation (-100%..+100%), anti-windup,
 * viscous damping, external torque disturbance impulse, and real step-response metrics.
 */

export const PID_PRESETS = {
  balanced: {
    label: "Critically Damped",
    kp: 2.2,
    ki: 0.45,
    kd: 0.52,
    setpoint: 90,
    note: "Fast rise with minimal overshoot and zero steady-state offset."
  },
  oscillate: {
    label: "Underdamped Ringing",
    kp: 4.8,
    ki: 1.35,
    kd: 0.08,
    setpoint: 90,
    note: "High proportional/integral gain with weak derivative damping induces ringing."
  },
  overdamped: {
    label: "Overdamped Sluggish",
    kp: 0.75,
    ki: 0.08,
    kd: 0.85,
    setpoint: 90,
    note: "Heavy derivative braking eliminates overshoot at the cost of slow settling."
  },
  pOnly: {
    label: "P-Only Steady Error",
    kp: 1.4,
    ki: 0.0,
    kd: 0.12,
    setpoint: 90,
    note: "Without integral action (Ki=0), static friction leaves persistent tracking offset."
  }
};

export function createPidState(presetKey = "balanced") {
  const preset = PID_PRESETS[presetKey] ?? PID_PRESETS.balanced;
  return {
    presetKey,
    kp: preset.kp,
    ki: preset.ki,
    kd: preset.kd,
    setpoint: preset.setpoint, // degrees (0..180)
    angle: 0,
    velocity: 0,
    integral: 0,
    prevError: preset.setpoint,
    pwm: 0, // -100..100 %
    timeSec: 0,
    stepStartSec: 0,
    peakAngle: 0,
    riseTimeSec: null,
    settledAtSec: null,
    trace: [{ t: 0, setpoint: preset.setpoint, angle: 0, pwm: 0 }]
  };
}

export function setPidSetpoint(state, deg) {
  const next = Math.min(180, Math.max(-180, Number(deg) || 0));
  if (Math.abs(next - state.setpoint) < 0.01) return;
  state.setpoint = next;
  state.stepStartSec = state.timeSec;
  state.peakAngle = state.angle;
  state.riseTimeSec = null;
  state.settledAtSec = null;
  state.prevError = next - state.angle;
}

export function injectPidDisturbance(state, impulseDegPerSec = -58) {
  state.velocity += Number(impulseDegPerSec) || -58;
}

export function stepPidSimulation(state, dt = 0.025) {
  const clampedDt = Math.min(0.05, Math.max(0.005, Number(dt) || 0.025));
  const kp = Math.min(10, Math.max(0, Number(state.kp) || 0));
  const ki = Math.min(5, Math.max(0, Number(state.ki) || 0));
  const kd = Math.min(3, Math.max(0, Number(state.kd) || 0));

  const error = state.setpoint - state.angle;
  const derivative = (error - state.prevError) / clampedDt;

  // Anti-windup: freeze integral accumulation while actuator is saturated in same direction
  const candidateIntegral = Math.max(-160, Math.min(160, state.integral + error * clampedDt));
  const rawControl = kp * error + ki * candidateIntegral + kd * derivative;
  const saturatedHigh = rawControl > 100 && error > 0;
  const saturatedLow = rawControl < -100 && error < 0;
  if (!saturatedHigh && !saturatedLow) {
    state.integral = candidateIntegral;
  }

  const control = kp * error + ki * state.integral + kd * derivative;
  const pwm = Math.max(-100, Math.min(100, control));

  // 2nd-order rotary plant: torque proportional to PWM, viscous damping, Coulomb bias at non-zero Ki check
  const inertia = 0.34;
  const viscous = 1.15;
  const staticLoad = 7.5; // constant gravitational / cable bias so Ki=0 visibly exhibits offset
  const accel = (pwm * 2.1 - viscous * state.velocity - staticLoad) / inertia;

  state.velocity += accel * clampedDt;
  state.angle += state.velocity * clampedDt;
  state.angle = Math.max(-220, Math.min(220, state.angle));
  state.prevError = error;
  state.pwm = pwm;
  state.timeSec += clampedDt;

  if (state.angle > state.peakAngle) state.peakAngle = state.angle;
  if (state.riseTimeSec === null && state.setpoint > 5 && state.angle >= state.setpoint * 0.9) {
    state.riseTimeSec = Number((state.timeSec - state.stepStartSec).toFixed(2));
  }

  state.trace.push({
    t: state.timeSec,
    setpoint: state.setpoint,
    angle: state.angle,
    pwm
  });
  if (state.trace.length > 220) state.trace.shift();
  return getPidMetrics(state);
}

export function getPidMetrics(state) {
  const sp = state.setpoint;
  const err = sp - state.angle;
  const overshootPct = sp > 1
    ? Math.max(0, ((state.peakAngle - sp) / Math.abs(sp)) * 100)
    : 0;
  return {
    angleDeg: Number(state.angle.toFixed(1)),
    steadyStateErrorDeg: Number(err.toFixed(1)),
    overshootPct: Number(overshootPct.toFixed(1)),
    riseTimeSec: state.riseTimeSec,
    pwmDutyPct: Number(state.pwm.toFixed(0)),
    timeSec: Number(state.timeSec.toFixed(2))
  };
}
