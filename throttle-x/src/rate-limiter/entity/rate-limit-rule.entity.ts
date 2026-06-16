import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('rate_limit_rules')
export class RateLimitRule {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  resource: string;

  @Column()
  limitCount: number;

  @Column()
  windowSeconds: number;

  @Column({ default: true })
  isActive: boolean;

  @Column({ nullable: true })
  capacity: number;

  @Column({ nullable: true })
  refillRate: number;
}