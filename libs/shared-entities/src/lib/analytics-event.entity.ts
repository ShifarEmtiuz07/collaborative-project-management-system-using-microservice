import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, Index } from 'typeorm';

@Entity('analytics_events')
export class AnalyticsEvent {
  @PrimaryGeneratedColumn()
  id!: number;

  @Index()
  @Column({ type: 'int', nullable: true })
  userId!: number | null;

  @Index()
  @Column({ type: 'int', nullable: true })
  taskId!: number | null;

  @Column({ type: 'varchar', length: 64 })
  eventType!: string; // 'user.login' | 'task.created' | 'task.assigned' | 'task.started' | 'task.completed'

  @CreateDateColumn()
  timestamp!: Date;

  @Column({ type: 'jsonb', nullable: true })
  payload?: any;
}
