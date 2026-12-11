import { describe, expect, test } from 'bun:test';
// Direct imports keep this suite independent of the browser/renderer layer.
import { Timeline, clamp, smooth } from '../src/engine/Timeline';
import { ScalarTrack, VectorTrack, seededRandom } from '../src/engine/Animation';
import { AdaptiveQuality, TIERS } from '../src/engine/Quality';

describe('Timeline', () => {
  test('requires a positive duration', () => {
    for (const duration of [0, -1, NaN]) {
      expect(() => new Timeline(duration)).toThrow('Timeline duration must be positive');
    }
  });

  test('loop seek wraps negative times and exact boundaries', () => {
    const timeline = new Timeline(10);
    for (const [input, result] of [[-1, 9], [-21, 9], [-10, 0], [10, 0], [23, 3]]) {
      timeline.seek(input);
      expect(timeline.time).toBe(result);
    }
  });

  test('loop=false clamps seek and tick to both boundaries', () => {
    const timeline = new Timeline(10, false);
    timeline.seek(-5);
    expect(timeline.time).toBe(0);
    timeline.seek(15);
    expect(timeline.time).toBe(10);
    timeline.seek(9);
    timeline.tick(5);
    expect(timeline.time).toBe(10);
  });

  test('pause blocks tick but not explicit seek; negative dt is ignored', () => {
    const timeline = new Timeline(10);
    timeline.tick(2);
    timeline.tick(-4);
    expect(timeline.time).toBe(2);
    timeline.paused = true;
    timeline.tick(5);
    expect(timeline.time).toBe(2);
    timeline.seek(7);
    expect(timeline.time).toBe(7);
    timeline.paused = false;
    timeline.tick(4);
    expect(timeline.time).toBe(1);
  });

  test('cue uses an inclusive start and exclusive end', () => {
    const first = { start: 2, end: 6, text: 'first', subtitle: 'subtitle' };
    const second = { start: 6, end: 9, text: 'second' };
    const timeline = new Timeline(10, false, [first, second]);
    timeline.seek(1.99);
    expect(timeline.cue()).toBeUndefined();
    timeline.seek(2);
    expect(timeline.cue()).toBe(first);
    timeline.seek(6);
    expect(timeline.cue()).toBe(second);
    timeline.seek(9);
    expect(timeline.cue()).toBeUndefined();
  });

  test('cue envelope fades in/out and vanishes outside the cue', () => {
    const cue = { start: 2, end: 8, text: 'fade' };
    const timeline = new Timeline(12, false, [cue]);
    for (const [time, opacity] of [[1, 0], [2, 0], [2.75, 0.5], [4, 1], [7.25, 0.5], [8, 0], [9, 0]]) {
      timeline.seek(time);
      expect(timeline.envelope(cue)).toBeCloseTo(opacity, 10);
    }
    timeline.seek(3);
    expect(timeline.envelope(cue, 2)).toBeCloseTo(0.5, 10);
  });
});

describe('clamp and smooth', () => {
  test('clamp supports default and custom ranges', () => {
    expect(clamp(-2)).toBe(0);
    expect(clamp(0.4)).toBe(0.4);
    expect(clamp(2)).toBe(1);
    expect(clamp(-8, -3, 4)).toBe(-3);
    expect(clamp(2, -3, 4)).toBe(2);
    expect(clamp(8, -3, 4)).toBe(4);
  });

  test('smooth clamps and applies cubic smoothstep', () => {
    expect(smooth(-1)).toBe(0);
    expect(smooth(0)).toBe(0);
    expect(smooth(0.25)).toBeCloseTo(0.15625, 10);
    expect(smooth(0.5)).toBe(0.5);
    expect(smooth(0.75)).toBeCloseTo(0.84375, 10);
    expect(smooth(1)).toBe(1);
    expect(smooth(2)).toBe(1);
  });
});

describe('ScalarTrack', () => {
  test('sorts copied keys without mutating the input', () => {
    const input = [{ time: 10, value: 10 }, { time: 0, value: 0 }];
    const track = new ScalarTrack(input);
    expect(track.keys.map(k => k.time)).toEqual([0, 10]);
    expect(input.map(k => k.time)).toEqual([10, 0]);
    input[1].value = 99;
    expect(track.at(0)).toBe(0);
  });

  test('holds boundary values outside the key range', () => {
    const track = new ScalarTrack([{ time: 2, value: 4 }, { time: 8, value: 12 }]);
    expect(track.at(-100)).toBe(4);
    expect(track.at(2)).toBe(4);
    expect(track.at(8)).toBe(12);
    expect(track.at(100)).toBe(12);
  });

  test('a single key is constant', () => {
    const track = new ScalarTrack([{ time: 5, value: 42 }]);
    for (const time of [-10, 5, 100]) expect(track.at(time)).toBe(42);
  });

  test('linear interpolation is selected by the destination key', () => {
    const track = new ScalarTrack([
      { time: 0, value: 0, ease: 'smooth' },
      { time: 4, value: 8, ease: 'linear' },
      { time: 8, value: 0, ease: 'linear' },
    ]);
    expect(track.at(1)).toBe(2);
    expect(track.at(4)).toBe(8);
    expect(track.at(5)).toBe(6);
  });

  test('default interpolation is smooth, explicit smooth is equivalent', () => {
    for (const ease of [undefined, 'smooth'] as const) {
      const track = new ScalarTrack([{ time: 0, value: 0, ease: 'linear' }, { time: 4, value: 8, ease }]);
      expect(track.at(1)).toBeCloseTo(1.25, 10);
      expect(track.at(2)).toBeCloseTo(4, 10);
      expect(track.at(3)).toBeCloseTo(6.75, 10);
    }
  });

  test('rejects empty keys and duplicate times even in unsorted input', () => {
    expect(() => new ScalarTrack([])).toThrow('A track needs at least one keyframe');
    expect(() => new ScalarTrack([{ time: 3, value: 1 }, { time: 0, value: 2 }, { time: 3, value: 4 }]))
      .toThrow('Duplicate keyframe time');
  });
});

describe('VectorTrack', () => {
  test('evaluates three independent scalar tracks and their boundaries', () => {
    const vector = new VectorTrack(
      new ScalarTrack([{ time: 0, value: 0 }, { time: 4, value: 8, ease: 'linear' }]),
      new ScalarTrack([{ time: 0, value: 0 }, { time: 4, value: 8 }]),
      new ScalarTrack([{ time: 0, value: -2 }]),
    );
    expect(vector.at(1)).toEqual([2, 1.25, -2]);
    expect(vector.at(-1)).toEqual([0, 0, -2]);
    expect(vector.at(10)).toEqual([8, 8, -2]);
    expect(vector.at(1)).toEqual([2, 1.25, -2]); // seeking back has no accumulated state
  });
});

describe('seededRandom', () => {
  const sequence = (seed: number, count = 100) => {
    const random = seededRandom(seed);
    return Array.from({ length: count }, () => random());
  };

  test('the same seed produces the same deterministic sequence', () => {
    expect(sequence(618)).toEqual(sequence(618));
    expect(sequence(-42)).toEqual(sequence(-42));
    expect(sequence(0)).toEqual(sequence(0));
  });

  test('different seeds differ and samples stay in [0, 1)', () => {
    const values = sequence(618, 1000);
    expect(values).not.toEqual(sequence(619, 1000));
    for (const value of values) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });
});

describe('AdaptiveQuality', () => {
  // One decision window consists of 180 accepted render-dt samples.
  const window = (quality: AdaptiveQuality, ms: number, target = 60) => {
    let changes = 0;
    for (let i = 0; i < 180; i++) if (quality.sample(ms, target)) changes++;
    return changes;
  };

  test('initial presets use desktop/mobile defaults', () => {
    expect(new AdaptiveQuality().preset).toBe(TIERS[2]);
    expect(new AdaptiveQuality(true).preset).toBe(TIERS[1]);
  });

  test('manual presets do not adapt', () => {
    const quality = new AdaptiveQuality();
    for (const preset of TIERS) {
      quality.setMode(preset.name);
      expect(quality.mode).toBe(preset.name);
      expect(quality.preset).toBe(preset);
      expect(window(quality, 80)).toBe(0);
      expect(window(quality, 1)).toBe(0);
      expect(quality.preset).toBe(preset);
    }
  });

  test('auto preserves the current tier and waits for a full window', () => {
    const quality = new AdaptiveQuality();
    quality.setMode('ultra');
    quality.setMode('auto');
    expect(quality.tier).toBe(3);
    for (let i = 0; i < 179; i++) expect(quality.sample(25, 60)).toBe(false);
    expect(quality.tier).toBe(3);
    expect(quality.sample(25, 60)).toBe(true);
    expect(quality.tier).toBe(2);
  });

  test('downgrade threshold is 1.18 of the budget', () => {
    const quality = new AdaptiveQuality();
    expect(window(quality, (1000 / 60) * 1.17)).toBe(0);
    expect(quality.tier).toBe(2);
    expect(window(quality, (1000 / 60) * 1.19)).toBe(1);
    expect(quality.tier).toBe(1);
  });

  test('upgrade threshold is 0.72 of the budget', () => {
    const quality = new AdaptiveQuality(true);
    expect(window(quality, (1000 / 60) * 0.73)).toBe(0);
    expect(window(quality, (1000 / 60) * 0.71)).toBe(1);
    expect(quality.tier).toBe(2);
  });

  test('120 target uses a 60 Hz baseline, 30 uses its own budget', () => {
    const quality = new AdaptiveQuality();
    expect(window(quality, 1000 / 60, 120)).toBe(0);
    expect(quality.tier).toBe(2);
    expect(window(quality, 25, 120)).toBe(1);
    expect(quality.tier).toBe(1);
    quality.reset();
    expect(window(quality, 30, 30)).toBe(0);
    expect(quality.tier).toBe(1);
    expect(window(quality, 40, 30)).toBe(1);
    expect(quality.tier).toBe(0);
  });

  test('cooldown suppresses two complete windows after a change', () => {
    const quality = new AdaptiveQuality();
    expect(window(quality, 25)).toBe(1);
    expect(quality.tier).toBe(1);
    expect(window(quality, 25)).toBe(0);
    expect(window(quality, 25)).toBe(0);
    expect(quality.tier).toBe(1);
    expect(window(quality, 25)).toBe(1);
    expect(quality.tier).toBe(0);
  });

  test('tiers cannot downgrade below low or upgrade above ultra', () => {
    const quality = new AdaptiveQuality();
    quality.setMode('low');
    quality.setMode('auto');
    expect(window(quality, 80)).toBe(0);
    expect(quality.tier).toBe(0);
    quality.setMode('ultra');
    quality.setMode('auto');
    expect(window(quality, 1)).toBe(0);
    expect(quality.tier).toBe(3);
  });

  test('invalid samples neither count toward the window nor trigger changes', () => {
    const quality = new AdaptiveQuality();
    for (let i = 0; i < 179; i++) quality.sample(25, 60);
    for (const ms of [0, -1, 101, 1000]) expect(quality.sample(ms, 60)).toBe(false);
    expect(quality.tier).toBe(2);
    expect(quality.sample(25, 60)).toBe(true);
    expect(quality.tier).toBe(1);
  });

  test('reset discards partial samples and cooldown but preserves mode/tier', () => {
    const quality = new AdaptiveQuality();
    for (let i = 0; i < 179; i++) quality.sample(25, 60);
    quality.reset();
    expect(quality.mode).toBe('auto');
    expect(quality.tier).toBe(2);
    expect(quality.sample(25, 60)).toBe(false);
    quality.reset();
    expect(window(quality, 25)).toBe(1);
    expect(quality.tier).toBe(1);
    quality.reset();
    expect(window(quality, 25)).toBe(1); // no remaining cooldown
    expect(quality.tier).toBe(0);
    quality.setMode('high');
    quality.reset();
    expect(quality.mode).toBe('high');
    expect(quality.tier).toBe(2);
  });

  test('setMode clears pending samples and cooldown', () => {
    const quality = new AdaptiveQuality();
    expect(window(quality, 25)).toBe(1);
    quality.setMode('auto');
    expect(window(quality, 25)).toBe(1);
    expect(quality.tier).toBe(0);
    quality.setMode('high');
    quality.setMode('auto');
    for (let i = 0; i < 179; i++) quality.sample(25, 60);
    quality.setMode('auto');
    expect(quality.sample(25, 60)).toBe(false);
    expect(quality.tier).toBe(2);
  });
});
