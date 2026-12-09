/**
 * Deterministic 8-bit educational virtual processor with 4 micro-phases
 * (FETCH -> DECODE -> EXECUTE -> WRITEBACK), 4 registers (R0..R3),
 * flags (Z, C, N), and 16-byte editable RAM (0x00..0x0F).
 *
 * Instruction encoding (1 byte = opcode<<4 | arg):
 *   0x0_ HALT
 *   0x1x LOAD R0, imm4  (or via next byte? Keep single-byte clean OR 2-byte!)
 * We use clean 1-byte / 2-byte hybrid OR 1-byte nibble encoding?
 * Better: clean 2-byte fixed instruction words at even addresses (8 instructions in 16 bytes)!
 * Wait: 16 bytes RAM holds BOTH code & data cleanly when we reserve bytes 0x0C..0x0F for data!
 * Wait: with 1-byte instruction encoding (`[opcode:4][reg:2][imm2/mode]`? No—only 2 bits left).
 * Clean 1-byte compact RISC encoding:
 *   bits 7..4 = opcode, bits 3..2 = regA (R0..R3), bits 1..0 = imm2 or regB (R0..R3)!
 * AND for LOAD/JMP immediate larger than 3, let's provide:
 *   0x0_ : HALT (stops execution cleanly)
 *   0x1d : MOVI Rd, nextByte   (2 bytes: [0x10|d, imm8] -> Rd = imm8)
 *   0x2x : ADD  Rd, Rs         (bits3..2=d, bits1..0=s -> Rd = Rd + Rs, updates Z/C/N)
 *   0x3x : SUB  Rd, Rs         (Rd = Rd - Rs, updates Z/C/N)
 *   0x4x : XOR  Rd, Rs         (Rd = Rd ^ Rs, updates Z/N)
 *   0x5x : SHL  Rd, shift1..3  (Rd = Rd << (s || 1), updates Z/C/N)
 *   0x6x : LOAD Rd, [addr]     (bits1..0 => data cell 0x0C + (bits1..0)) -> Rd = RAM[0x0C + idx]
 *   0x7x : STOR Rd, [addr]     (RAM[0x0C + idx] = Rd)
 *   0x8x : JNZ  Rd, targetByte (2 bytes: [0x80|d, addr4] -> if Rd !== 0 jump to addr4)
 * Look how clean that is! Instructions fit easily in 0x00..0x0B while RAM 0x0C..0x0F holds live memory!
 */

export const MICRO_PHASES = ["FETCH", "DECODE", "EXECUTE", "WRITEBACK"];

export const OPCODE_NAMES = {
  0x0: "HALT",
  0x1: "MOVI",
  0x2: "ADD",
  0x3: "SUB",
  0x4: "XOR",
  0x5: "SHL",
  0x6: "LOAD",
  0x7: "STOR",
  0x8: "JNZ"
};

export const CPU_PROGRAMS = {
  sum: {
    label: "Loop Sum 1..5",
    description: "Accumulates 5 + 4 + 3 + 2 + 1 into R0 (expected R0 = 15 / 0x0F) and writes result to RAM[0x0C].",
    // 0x00: MOVI R0, 0      -> [0x10, 0x00]
    // 0x02: MOVI R1, 5      -> [0x14, 0x05]
    // 0x04: MOVI R2, 1      -> [0x18, 0x01]
    // 0x06: ADD  R0, R1     -> [0x21]  (loop: R0 += R1)
    // 0x07: SUB  R1, R2     -> [0x36]  (R1 -= 1)
    // 0x08: JNZ  R1, 0x06   -> [0x84, 0x06]
    // 0x0A: STOR R0, [0x0C] -> [0x70]
    // 0x0B: HALT            -> [0x00]
    ram: [0x10, 0x00, 0x14, 0x05, 0x18, 0x01, 0x21, 0x36, 0x84, 0x06, 0x70, 0x00, 0x00, 0x00, 0x00, 0x00]
  },
  ascii: {
    label: 'ASCII Buffer "ADA"',
    description: 'Loads ASCII codes from 0x0C..0x0E ("ADA"), XOR-masks letter A vs D, and inspects RAM bytes.',
    // 0x00: LOAD R0, [0x0C] -> [0x60] ('A' = 65)
    // 0x01: LOAD R1, [0x0D] -> [0x65] ('D' = 68)
    // 0x02: XOR  R0, R1     -> [0x41] (65 ^ 68 = 5)
    // 0x03: LOAD R2, [0x0E] -> [0x6A] ('A' = 65)
    // 0x04: SHL  R0, 1      -> [0x51] (5 << 1 = 10)
    // 0x05: STOR R0, [0x0F] -> [0x73]
    // 0x06: HALT            -> [0x00]
    ram: [0x60, 0x65, 0x41, 0x6a, 0x51, 0x73, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 65, 68, 65, 0]
  },
  bitwise: {
    label: "Bitwise Shift & Mask",
    description: "Doubles operand via left-shifts (SHL) and verifies 8-bit carry flag overflow.",
    // 0x00: MOVI R0, 0x48   -> [0x10, 0x48] (72)
    // 0x02: SHL  R0, 1      -> [0x51]       (144)
    // 0x03: SHL  R0, 1      -> [0x51]       (288 -> 0x20, Carry=1!)
    // 0x04: MOVI R1, 0x0F   -> [0x14, 0x0F]
    // 0x06: ADD  R0, R1     -> [0x21]       (0x2F = 47)
    // 0x07: STOR R0, [0x0C] -> [0x70]
    // 0x08: HALT            -> [0x00]
    ram: [0x10, 0x48, 0x51, 0x51, 0x14, 0x0f, 0x21, 0x70, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]
  },
  countdown: {
    label: "EV3 PWM Ramp",
    description: "Steps duty value in RAM[0x0C] up to threshold and tests zero flag termination.",
    // 0x00: LOAD R0, [0x0C] -> [0x60] (start=0x10)
    // 0x01: MOVI R1, 0x20   -> [0x14, 0x20]
    // 0x03: ADD  R0, R1     -> [0x21] (0x30)
    // 0x04: STOR R0, [0x0D] -> [0x71]
    // 0x05: MOVI R2, 0x30   -> [0x18, 0x30]
    // 0x07: SUB  R0, R2     -> [0x32] (0 -> Z=1)
    // 0x08: HALT            -> [0x00]
    ram: [0x60, 0x14, 0x20, 0x21, 0x71, 0x18, 0x30, 0x32, 0x00, 0x00, 0x00, 0x00, 0x10, 0x00, 0x00, 0x00]
  }
};

export function createCpuState(programKey = "sum") {
  const prog = CPU_PROGRAMS[programKey] ?? CPU_PROGRAMS.sum;
  return {
    programKey,
    regs: [0, 0, 0, 0],
    pc: 0,
    ir: 0,
    operand: 0,
    phase: 0, // 0=FETCH, 1=DECODE, 2=EXECUTE, 3=WRITEBACK
    cycles: 0,
    instructionsRetired: 0,
    halted: false,
    flags: { Z: true, C: false, N: false },
    ram: prog.ram.map(b => b & 0xff),
    bus: {
      stage: "IDLE",
      addr: 0,
      data: 0,
      aluOp: "NONE",
      aluA: 0,
      aluB: 0,
      aluOut: 0,
      writeReg: -1,
      writeRam: -1,
      summary: "Ready at PC = 0x00. Press Step Micro-Cycle or Run."
    }
  };
}

export function disassembleAt(ram, addr) {
  const byte = ram[addr] & 0xff;
  const op = (byte >> 4) & 0x0f;
  const rd = (byte >> 2) & 0x03;
  const rs = byte & 0x03;
  const next = ram[(addr + 1) & 0x0f] & 0xff;
  switch (op) {
    case 0x0: return { mnemonic: "HALT", len: 1 };
    case 0x1: return { mnemonic: `MOVI R${rd}, 0x${next.toString(16).toUpperCase().padStart(2, "0")}`, len: 2 };
    case 0x2: return { mnemonic: `ADD R${rd}, R${rs}`, len: 1 };
    case 0x3: return { mnemonic: `SUB R${rd}, R${rs}`, len: 1 };
    case 0x4: return { mnemonic: `XOR R${rd}, R${rs}`, len: 1 };
    case 0x5: return { mnemonic: `SHL R${rd}, ${rs || 1}`, len: 1 };
    case 0x6: return { mnemonic: `LOAD R${rd}, [0x0${(12 + rs).toString(16).toUpperCase()}]`, len: 1 };
    case 0x7: return { mnemonic: `STOR R${rd}, [0x0${(12 + rs).toString(16).toUpperCase()}]`, len: 1 };
    case 0x8: return { mnemonic: `JNZ R${rd}, 0x${(next & 0x0f).toString(16).toUpperCase().padStart(2, "0")}`, len: 2 };
    default: return { mnemonic: `NOP (0x${byte.toString(16).toUpperCase()})`, len: 1 };
  }
}

export function setCpuRamByte(cpu, addr, value) {
  const safeAddr = Math.max(0, Math.min(15, Math.round(Number(addr) || 0)));
  const safeVal = Math.max(0, Math.min(255, Math.round(Number(value) || 0))) & 0xff;
  cpu.ram[safeAddr] = safeVal;
  return cpu.ram[safeAddr];
}

export function stepCpuMicroCycle(cpu) {
  if (cpu.halted) return cpu;

  cpu.cycles += 1;
  const phaseName = MICRO_PHASES[cpu.phase];

  if (phaseName === "FETCH") {
    const addr = cpu.pc & 0x0f;
    cpu.ir = cpu.ram[addr] & 0xff;
    cpu.operand = cpu.ram[(addr + 1) & 0x0f] & 0xff;
    cpu.bus = {
      stage: "FETCH",
      addr,
      data: cpu.ir,
      aluOp: "NONE",
      aluA: 0,
      aluB: 0,
      aluOut: 0,
      writeReg: -1,
      writeRam: -1,
      summary: `FETCH: MAR <- 0x0${addr.toString(16).toUpperCase()}, IR <- RAM[0x0${addr.toString(16).toUpperCase()}] (0x${cpu.ir.toString(16).toUpperCase().padStart(2, "0")})`
    };
    cpu.phase = 1;
    return cpu;
  }

  const op = (cpu.ir >> 4) & 0x0f;
  const rd = (cpu.ir >> 2) & 0x03;
  const rs = cpu.ir & 0x03;
  const dis = disassembleAt(cpu.ram, cpu.pc & 0x0f);

  if (phaseName === "DECODE") {
    cpu.bus = {
      stage: "DECODE",
      addr: cpu.pc & 0x0f,
      data: cpu.ir,
      aluOp: OPCODE_NAMES[op] || "NOP",
      aluA: cpu.regs[rd],
      aluB: op === 0x1 ? cpu.operand : cpu.regs[rs],
      aluOut: 0,
      writeReg: -1,
      writeRam: -1,
      summary: `DECODE: ${dis.mnemonic} (R${rd}=${cpu.regs[rd]}, R${rs}=${cpu.regs[rs]})`
    };
    cpu.phase = 2;
    return cpu;
  }

  if (phaseName === "EXECUTE") {
    let aluOut = 0;
    let carry = false;
    let aluOp = OPCODE_NAMES[op] || "NOP";
    let a = cpu.regs[rd];
    let b = cpu.regs[rs];

    if (op === 0x0) {
      aluOp = "HALT";
      aluOut = 0;
    } else if (op === 0x1) {
      a = cpu.operand;
      b = 0;
      aluOut = cpu.operand & 0xff;
    } else if (op === 0x2) {
      const raw = a + b;
      carry = raw > 255;
      aluOut = raw & 0xff;
    } else if (op === 0x3) {
      const raw = a - b;
      carry = raw < 0;
      aluOut = raw & 0xff;
    } else if (op === 0x4) {
      aluOut = (a ^ b) & 0xff;
    } else if (op === 0x5) {
      const shift = rs || 1;
      b = shift;
      const raw = a << shift;
      carry = raw > 255;
      aluOut = raw & 0xff;
    } else if (op === 0x6) {
      const targetAddr = 12 + rs;
      a = targetAddr;
      aluOut = cpu.ram[targetAddr] & 0xff;
    } else if (op === 0x7) {
      aluOut = a;
    } else if (op === 0x8) {
      b = cpu.operand & 0x0f;
      aluOut = a !== 0 ? 1 : 0;
    }

    cpu.pendingWrite = { op, rd, rs, aluOut, carry, len: dis.len };
    cpu.bus = {
      stage: "EXECUTE",
      addr: op === 0x6 || op === 0x7 ? 12 + rs : cpu.pc & 0x0f,
      data: aluOut,
      aluOp,
      aluA: a,
      aluB: b,
      aluOut,
      writeReg: -1,
      writeRam: -1,
      summary: `EXECUTE: ${aluOp} -> result 0x${aluOut.toString(16).toUpperCase().padStart(2, "0")} (${aluOut})${carry ? " [CARRY]" : ""}`
    };
    cpu.phase = 3;
    return cpu;
  }

  // WRITEBACK
  const pending = cpu.pendingWrite || { op, rd, rs, aluOut: 0, carry: false, len: 1 };
  let writeReg = -1;
  let writeRam = -1;
  let nextPc = (cpu.pc + pending.len) & 0x0f;

  if (pending.op === 0x0) {
    cpu.halted = true;
    nextPc = cpu.pc & 0x0f;
  } else if (pending.op >= 0x1 && pending.op <= 0x6) {
    cpu.regs[pending.rd] = pending.aluOut & 0xff;
    writeReg = pending.rd;
    cpu.flags = {
      Z: cpu.regs[pending.rd] === 0,
      C: Boolean(pending.carry),
      N: (cpu.regs[pending.rd] & 0x80) !== 0
    };
  } else if (pending.op === 0x7) {
    writeRam = 12 + pending.rs;
    cpu.ram[writeRam] = pending.aluOut & 0xff;
  } else if (pending.op === 0x8) {
    if (cpu.regs[pending.rd] !== 0) {
      nextPc = cpu.operand & 0x0f;
    }
  }

  cpu.pc = nextPc;
  cpu.instructionsRetired += 1;
  cpu.phase = 0;

  let note = `WRITEBACK: PC -> 0x0${cpu.pc.toString(16).toUpperCase()}`;
  if (cpu.halted) note = "WRITEBACK: CPU HALTED cleanly.";
  else if (writeReg !== -1) note = `WRITEBACK: R${writeReg} <- ${cpu.regs[writeReg]}, PC -> 0x0${cpu.pc.toString(16).toUpperCase()}`;
  else if (writeRam !== -1) note = `WRITEBACK: RAM[0x0${writeRam.toString(16).toUpperCase()}] <- ${cpu.ram[writeRam]}, PC -> 0x0${cpu.pc.toString(16).toUpperCase()}`;

  cpu.bus = {
    stage: "WRITEBACK",
    addr: writeRam !== -1 ? writeRam : cpu.pc,
    data: pending.aluOut,
    aluOp: OPCODE_NAMES[pending.op] || "NOP",
    aluA: pending.op,
    aluB: pending.rd,
    aluOut: pending.aluOut,
    writeReg,
    writeRam,
    summary: note
  };
  return cpu;
}

export function stepCpuInstruction(cpu) {
  if (cpu.halted) return cpu;
  let guard = 0;
  do {
    stepCpuMicroCycle(cpu);
    guard++;
  } while (!cpu.halted && cpu.phase !== 0 && guard < 8);
  return cpu;
}

export function runCpuToHalt(cpu, maxInstructions = 64) {
  let steps = 0;
  while (!cpu.halted && steps < maxInstructions) {
    stepCpuInstruction(cpu);
    steps++;
  }
  return cpu;
}
