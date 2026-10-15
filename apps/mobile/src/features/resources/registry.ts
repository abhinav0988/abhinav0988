import { applications, companies, interviews } from '../career/configs';
import { codeChanges, communication, journal, microservices, weakPoints } from '../growth/configs';
import { calendarEvents, dailyLogs, notes, resources, studyTopics, targets, tasks } from '../learning/configs';
import { benchmarks, jobPosts, negotiations, offers } from '../salary/configs';
import { recurrences } from '../schedule/configs';
import { setResourceLookup } from './lookup';
import type { ResourceConfig } from './types';

/** Every `registerCrud`-backed API resource the app manages through the generic list/detail/form screens. */
export const RESOURCES: ResourceConfig[] = [
  companies,
  applications,
  interviews,
  studyTopics,
  dailyLogs,
  targets,
  tasks,
  notes,
  resources,
  calendarEvents,
  microservices,
  codeChanges,
  journal,
  weakPoints,
  communication,
  benchmarks,
  offers,
  negotiations,
  jobPosts,
  recurrences,
] as ResourceConfig[];

const byKey = new Map(RESOURCES.map((r) => [r.key, r]));
export const getResource = (key: string | undefined) => (key ? byKey.get(key) : undefined);

setResourceLookup((key) => byKey.get(key));
