export const styles = ['knight', 'grandmother', 'pirate'] as const;
export type StyleId = (typeof styles)[number];
export const lateness = ['hours', 'day', 'week', 'month', 'year', 'lost'] as const;
export type Lateness = (typeof lateness)[number];
