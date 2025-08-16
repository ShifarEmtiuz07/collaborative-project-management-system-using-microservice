
import { Column, CreateDateColumn, Entity, ManyToMany, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { UserEntity } from './user.entity';

@Entity()
export class TaskEntity {

@PrimaryGeneratedColumn()
  id!: number;
  @Column()
  title!: string; 
  @Column({ type: 'text', nullable: true })
  priority!: string;
  @Column()
  status!: string;
   @Column({nullable:true})
  projectId!: number;

 // @Column()
  @CreateDateColumn()
  start_time?: Date;

  @Column({ nullable: true })
  estimated_time?: Date;

  @Column({ nullable: true })
  completed_time?: Date;

  @Column({ nullable: true })
  duration_seconds?: number;

  @Column({ type:'simple-array', nullable: true })
  requiredSkills!: string[];

  @Column({ type: 'simple-json', nullable: true })
  dependsOn?: number[];
  
//   @Column({nullable: true,type:'simple-array'})
//   assignedTo: number[];

  @ManyToOne(()=>UserEntity,(userEntity=>userEntity.tasks))
  users!: UserEntity;

}
