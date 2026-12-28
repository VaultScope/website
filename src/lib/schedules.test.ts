import { describe, expect, it } from 'vitest';
import { START, stepsText, timesOf, timesText, whenOf, type Times } from './schedules';

const cron = (text: string): Times => {
  const [minute, hour, day_of_month, month, day_of_week] = text.split(' ');
  return { minute, hour, day_of_month, month, day_of_week };
};

describe('schedules', () => {
  it('reads times the form can show, and gives the same times back', () => {
    for (const [text, rhythm, words] of [
      ['0 4 * * *', 'daily', 'Daily at 04:00'],
      ['15 */6 * * *', 'hours', 'Every 6 hours at 15 minutes past'],
      ['0 * * * *', 'hours', 'Every hour'],
      ['30 5 * * 0,1', 'weekly', 'Mon, Sun at 05:30'],
      ['30 5 * * 3', 'weekly', 'Wednesday at 05:30'],
      ['5 23 28 * *', 'monthly', 'Monthly on day 28 at 23:05'],
      ['*/10 8-18 * * 1-5', 'own', 'Cron */10 8-18 * * 1-5'],
      ['0 4 1 1 *', 'own', 'Cron 0 4 1 1 *'],
      ['0 */5 * * *', 'own', 'Cron 0 */5 * * *'],
    ] as const) {
      const when = whenOf(cron(text));
      expect([when.rhythm, timesText(cron(text))]).toEqual([rhythm, words]);
      expect(timesOf(when)).toEqual(cron(text));
    }
    expect(timesText(cron('0 6 * * 1-5'))).toBe('Monday to Friday at 06:00');
    expect(timesOf(START)).toEqual(cron('0 4 * * *'));
  });

  it('says what happens, in order', () => {
    expect(stepsText([{ action: 'command', command: 'say Restart soon', wait_seconds: 0 }, { action: 'restart', wait_seconds: 300 }])).toBe('“say Restart soon”, after 5 min: Restart');
  });
});
