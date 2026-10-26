import { entityHref, webLinkToHref } from '../navigation';

describe('webLinkToHref (server notification links → mobile routes)', () => {
  it('maps resource pages, items and create links', () => {
    expect(webLinkToHref('/applications')).toBe('/r/applications');
    expect(webLinkToHref('/interviews?id=abc')).toBe('/r/interviews/abc');
    expect(webLinkToHref('/study-plan?id=t1')).toBe('/r/study-topics/t1');
    expect(webLinkToHref('/targets?new=1')).toBe('/r/targets/edit');
  });

  it('maps screens, the missed tab and salary tabs', () => {
    expect(webLinkToHref('/')).toBe('/');
    expect(webLinkToHref('/schedule')).toBe('/schedule');
    expect(webLinkToHref('/schedule?tab=missed')).toBe('/schedule/missed');
    expect(webLinkToHref('/salary-intelligence')).toBe('/salary');
    expect(webLinkToHref('/salary-intelligence?tab=offers')).toBe('/salary/offers');
    expect(webLinkToHref('/salary-intelligence?tab=nope')).toBe('/salary');
  });

  it('opens self-care reminder notifications', () => {
    expect(webLinkToHref('/self-care/water?view=reminders')).toBe('/self-care/water?view=reminders');
    expect(webLinkToHref('/self-care/water?entry=routine%3Aqa')).toBe('/self-care/detail?id=routine%3Aqa');
    expect(webLinkToHref('/self-care/reports')).toBe('/self-care/reports');
    expect(webLinkToHref('/self-care/invalid')).toBeNull();
  });

  it('rejects unknown, external and empty links', () => {
    expect(webLinkToHref('/unknown-page')).toBeNull();
    expect(webLinkToHref('https://evil.example/applications')).toBeNull();
    expect(webLinkToHref('')).toBeNull();
    expect(webLinkToHref(null)).toBeNull();
  });
});

describe('entityHref (search hits, activity feed)', () => {
  it('maps entity types to resource routes', () => {
    expect(entityHref('application', 'a1')).toBe('/r/applications/a1');
    expect(entityHref('journal_entry', 'j1')).toBe('/r/journal/j1');
    expect(entityHref('salary_offer', 'o1')).toBe('/r/salary-offers/o1');
    expect(entityHref('task', null)).toBe('/r/tasks');
  });

  it('sends the salary profile to the salary hub and ignores unknown types', () => {
    expect(entityHref('salary_profile', 'x')).toBe('/salary');
    expect(entityHref('mystery', 'x')).toBeNull();
    expect(entityHref(null, 'x')).toBeNull();
  });
});
it('routes a habit notification to its original reminder details',()=>{expect(webLinkToHref('/self-care/habits?reminder=habit-rule%3Aqa%3Aoriginal')).toBe('/self-care/habit-reminder?id=habit-rule%3Aqa%3Aoriginal');});
