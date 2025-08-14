import { name } from './../../../../../node_modules/@leichtgewicht/ip-codec/types/index.d';
import { calculateScore } from './../../../../../libs/common/src/Algorithm/scoringAlgorithm';
import { Inject, Injectable, InternalServerErrorException } from '@nestjs/common';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { CompleteTaskRequest, CreateTaskRequest, CreateTaskResponse, Empty, ListTasksResponse, Task, UpdateTaskRequest } from 'types/proto/task';
import { Brackets, Repository } from 'typeorm';
import { TaskEntity } from '../../../../../libs/shared-entities/src/lib/task.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { UserEntity } from '../../../../../libs/shared-entities/src/lib/user.entity';
import { NotificationPublisherService } from './notificationPublisher.service';
import { ANALYTICS_SERVICE, PROJECT_SERVICE } from './constants';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';


@Injectable()
export class TaskService {

  constructor(
    @InjectRepository(TaskEntity) private readonly taskRepository: Repository<TaskEntity>,
    @InjectRepository(UserEntity) private readonly userRepository: Repository<UserEntity>,
    private readonly notificationPublisher: NotificationPublisherService,
    @Inject(PROJECT_SERVICE) private readonly projectClient: ClientProxy,
     @Inject(ANALYTICS_SERVICE) private readonly analyticsClient: ClientProxy,
  ) { }
  async createTask(createTask: CreateTaskRequest) {
    try {


      // console.log( createTask);
      // const userId:number = createTask.assignedTo ;
      //  console.log( userId);
      //   const user= await this.userRepository.findOne({ where: { id: userId } });


      //   if(!user) {
      //     throw new Error(`User with ID ${userId} not found`);
      //   }
      const task = await this.taskRepository.create({
        title: createTask.title,
        requiredSkills: createTask.requiredSkills,
        priority: createTask.priority,
        status: createTask.status,
        projectId: createTask.projectId,
        //assignedTo: createTask.assignedTo,
        users: null,
      });
      const savedTask = await this.taskRepository.save(task);

      const users = await this.userRepository.find();
      const usersId: number[] = users.map(user => user.id);
      //console.log('Users ID:', usersId);

      await this.notificationPublisher.notifyAllUsers(
        usersId,
        `A new task "${savedTask.title}" has been created.`
      );

      const project = await firstValueFrom(
        this.projectClient.send('project_retrieved', savedTask.projectId)
      );
      if (!project) throw new Error('Failed to retrieved project from projet service');

      //console.log('Task created:', savedTask);

      const createNewTask: Task = {
        id: savedTask.id,
        title: savedTask.title,
        requiredSkills: savedTask.requiredSkills,
        priority: savedTask.priority,
        status: savedTask.status,
        projectId: savedTask.projectId,
        users: null,
        project: project ? {
          id: project.id,
          name: project.name,
          description: project.description
        } : null,
        dependsOn: savedTask.dependsOn,
        //  {
        //     id: savedTask.users.id,
        //     username: savedTask.users.userName,
        //     role: savedTask.users.roles // Assuming roles is an array
        //  }
      }

      this.analyticsClient.emit('task.created', { userId:null,taskId:savedTask.id, payload: null });

      return { message: 'Task created successfully', task: createNewTask };
    } catch (error) {
      console.error('Error creating task:', error);
      throw new Error('Failed to create task');
    }

  }

  async getTask(id: number): Promise<Task> {

    try {

      //console.log(`Retrieving task with ID: ${id}`);

      const findTask = await this.taskRepository.findOne({ where: { id: id }, relations: ['users'] });

      if (!findTask) {
        throw new Error(`Task with ID ${id} not found`);
      }

      // if (!findTask.projectId) {
      //   throw new Error(`Task with ID ${id} has no projectId`);
      // }


      let project;
      if (findTask.projectId) {
        project = await firstValueFrom(
          this.projectClient.send('project_retrieved', findTask.projectId)
        );
      }


      console.log('Project found:', project);
      console.log('Task found:', findTask);

      const response = {
        id: findTask.id,
        title: findTask.title,
        requiredSkills: findTask.requiredSkills,
        priority: findTask.priority,
        status: findTask.status,
        projectId: findTask.projectId,
        users: findTask.users ? {
          id: findTask.users.id || null,
          username: findTask.users.userName || null,
          role: findTask.users.roles || null,
        } : null,
        project: project ? {
          id: project.id,
          name: project.name,
          description: project.description
        } : null,
        dependsOn: findTask.dependsOn,
      };

      //console.log('Final response to send:', response);
      return response;
    } catch (error) {
      console.error('Error retrieving task:', error);
    }
  }


  //  async listTasks() : Promise<ListTasksResponse> {

  //  try{

  //     const tasks =await this.taskRepository.find();

  //     if (!tasks || tasks.length === 0) {
  //       throw new Error('No tasks found');
  //     }

  //     return tasks.map(task => ({
  //       id: task.id,
  //       title: task.title,
  //       requiredSkills: task.requiredSkills,
  //       priority: task.priority,
  //       status: task.status,
  //       users: {
  //         id: task.users.id,
  //         username: task.users.userName,
  //         role: task.users.roles
  //  }}))
  //  }catch(error) {
  //     console.error('Error listing tasks:', error); 
  //  }  
  //   }

  async listTasks(): Promise<ListTasksResponse> {
    try {
      const tasks = await this.taskRepository.find();
      console.log(tasks)

      if (!tasks || tasks.length === 0) {
        return { tasks: [] };
      }

      return {
        tasks: await Promise.all(
          tasks.map(async (task) => {
            let project;


            if (task.projectId) {
              project = await firstValueFrom(
                this.projectClient.send('project_retrieved', task.projectId)
              );
            }

            return {
              id: task.id,
              title: task.title,
              requiredSkills: task.requiredSkills,
              priority: task.priority,
              status: task.status,
              projectId: task.projectId,
              users: task.users
                ? {
                  id: task.users.id,
                  username: task.users.userName,
                  role: task.users.roles,
                }
                : null,
              project: project
                ? {
                  id: project.id,
                  name: project.name,
                  description: project.description,
                }
                : null,
              dependsOn: task.dependsOn,
            };
          })
        ),
      };



    } catch (error) {
      console.error('Error listing tasks:', error);
      throw error;
    }
  }

  async updateTask(request: UpdateTaskRequest) {

    try {

      const taskId = request.id;

      const task = await this.taskRepository.findOne({ where: { id: taskId } });
      if (!task) {
        throw new Error(`Task with ID ${taskId} not found`);
      }
      // console.log('Task found from service:', task);






      Object.assign(task, {
        id: taskId,
        title: request.title,
        requiredSkills: request.requiredSkills,
        priority: request.priority,
        status: request.status,
        projectId: request.projectId,
        dependsOn: request.dependsOn,
        // users: {
        //   id: task.users.id,
        //   userName: task.users.userName,
        //   roles: task.users.roles 
        // }
      })


      const updatedTask = await this.taskRepository.save(task);

      let project;

      if (updatedTask.projectId) {
        project = await firstValueFrom(
          this.projectClient.send('project_retrieved', updatedTask.projectId)
        );
      }


      if (!project) throw new Error('Failed to retrieved project from projet service');

      if (task.users) {
        await this.notificationPublisher.notifyUser(
          task.users.id,
          `Task: "${task.title}" has been updated.`

        );
      } else {
        const users = await this.userRepository.find();
        const usersId: number[] = users.map(user => user.id);
        await this.notificationPublisher.notifyAllUsers(
          usersId,
          `Task: "${task.title}" has been updated.`
        );
      }

      return {
        id: updatedTask.id,
        title: updatedTask.title,
        requiredSkills: updatedTask.requiredSkills,
        priority: updatedTask.priority,
        status: updatedTask.status,
        projectId: updatedTask.projectId,
        users: updatedTask.users ? {
          id: updatedTask.users.id,
          username: updatedTask.users.userName,
          role: updatedTask.users.roles
        } : null,
        project: project
          ? {
            id: project.id,
            name: project.name,
            description: project.description,
          }
          : null,
        dependsOn: updatedTask.dependsOn,

      };

    } catch (error) {
      console.error('Error updating task:', error);
      throw new Error('Failed to update task');

    }
  }



  async completeTask(request: CompleteTaskRequest) {

    try {

      const taskId = request.id;

      const task = await this.taskRepository.findOne({ where: { id: taskId }, relations: ['users'] });
      if (!task) {
        throw new Error(`Task with ID ${taskId} not found`);
      }
      // console.log('Task found from service:', task);


      task.status = 'Completed';

      await this.taskRepository.save(task);



      if (task.users) {
        await this.notificationPublisher.notifyUser(
          task.users.id,
          `Task: "${task.title}" is completed`

        );
      }

       this.analyticsClient.emit('task.completed', { userId: task.users.id,taskId:task.id, payload: null });

      return { message: "Task completed successfully" }


    } catch (error) {
      console.error('Error updating task:', error);
      throw new Error('Failed to update task');

    }
  }


  async deleteTask(id: number) {

    try {
      const task = await this.taskRepository.findOne({ where: { id: id } });
      if (!task) {
        throw new Error(`Task with ID ${id} not found`);
      }

      await this.taskRepository.remove(task);
      return { message: `Task with ID ${id} deleted successfully`, success: true };
    }
    catch (error) {
      console.error('Error deleting task:', error);
      throw new Error('Failed to delete task');
    }


  }

  // async assignTasks(request: Empty): Promise<ListTasksResponse> {
  //   // const allTasks = await this.taskRepository.find({ where: { status: 'Pending', } }); //users: null

  //   const tasks = await this.taskRepository
  //     .createQueryBuilder('task')
  //     .leftJoinAndSelect('task.users', 'users')
  //     .where('task.status = :status', { status: 'Pending' })
  //     .orderBy(
  //       `CASE 
  //      WHEN task.priority = 'High' THEN 1 
  //      WHEN task.priority = 'Medium' THEN 2 
  //      WHEN task.priority = 'Low' THEN 3 
  //      ELSE 4 
  //    END`
  //     )
  //     .addOrderBy('task.id', 'ASC')
  //     .getMany();

  //     // console.log(tasks);

  //   const users = await this.userRepository.find();


  //   for (const task of tasks) {
  //     let bestUser = null;
  //     let bestScore = -1;

  //     for (const user of users) {
  //       if (user.currentTask >= user.maxTask) continue;
  //       const score = calculateScore(user, task);

  //       if (score > bestScore) {
  //         bestScore = score;
  //         bestUser = user;
  //       }
  //     }

  //     if (bestUser) {

  //       task.users = bestUser;
  //       task.status = 'in_progress';
  //       bestUser.currentTask += 1;

  //       await this.taskRepository.save(task);


  //       await this.userRepository.save(bestUser);

  //       await this.notificationPublisher.notifyUser(
  //         bestUser.id,
  //         `You have been assigned a new task: "${task.title}".`
  //       );

  //     }
  //   }

  //   // return {
  //   //   tasks: tasks.map(task => ({
  //   //     id: task.id,
  //   //     title: task.title,
  //   //     requiredSkills: task.requiredSkills,
  //   //     priority: task.priority,
  //   //     status: task.status,
  //   //     projectId: task.projectId,
  //   //     users: task.users ?
  //   //       {
  //   //         id: task.users.id,
  //   //         username: task.users.userName,
  //   //         role: task.users.roles,
  //   //       } : null
  //   //   })),
  //   // };

  //   return {
  //     tasks: await Promise.all(
  //       tasks.map(async (task) => {
  //         let project;
  //         if (task.projectId) {
  //           project = await firstValueFrom(
  //             this.projectClient.send('project_retrieved', task.projectId)
  //           );
  //         }

  //         return {
  //           id: task.id,
  //           title: task.title,
  //           requiredSkills: task.requiredSkills,
  //           priority: task.priority,
  //           status: task.status,
  //           projectId: task.projectId,
  //           users: task.users
  //             ? {
  //               id: task.users.id,
  //               username: task.users.userName,
  //               role: task.users.roles,
  //             }
  //             : null,
  //           project: project
  //             ? {
  //               id: project.id,
  //               name: project.name,
  //               description: project.description,
  //             }
  //             : null,
  //         };
  //       })
  //     ),
  //   };


  // }



  async assignTasks(request: Empty): Promise<ListTasksResponse> {
   

   try{

     const tasks = await this.taskRepository
      .createQueryBuilder('task')
      .leftJoinAndSelect('task.users', 'users')
      .where('task.status = :status', { status: 'Pending' })
      .andWhere(
        new Brackets(qb => {
          qb.where('task.dependsOn IS NULL')
            .orWhere("task.dependsOn = ''"); 
        })
      )
      .orderBy(
        `CASE 
       WHEN task.priority = 'High' THEN 1 
       WHEN task.priority = 'Medium' THEN 2 
       WHEN task.priority = 'Low' THEN 3 
       ELSE 4 
     END`
      )
      .addOrderBy('task.id', 'ASC')
      .getMany();

     //console.log(tasks);

    //  if(tasks.length <= 0) {
    //   throw new InternalServerErrorException('No tasks available for assignment');
    //  }


    const users = await this.userRepository.find();
    const processedTaskIds: number[] = [];


    for (const task of tasks) {
      let bestUser = null;
      let bestScore = -1;

      for (const user of users) {
        if (user.currentTask >= user.maxTask) continue;
        const score = calculateScore(user, task);

        if (score > bestScore) {
          bestScore = score;
          bestUser = user;
        }
      }

      if (bestUser) {

        task.users = bestUser;
        task.status = 'in_progress';
        bestUser.currentTask += 1;

        await this.taskRepository.save(task);


        await this.userRepository.save(bestUser);

        await this.notificationPublisher.notifyUser(
          bestUser.id,
          `You have been assigned a new task: "${task.title}".`
        );

         this.analyticsClient.emit('task.assigned', { userId: task.users.id,taskId:task.id, payload: null });

         processedTaskIds.push(task.id);

      }
    }
    // console.log(processedTaskIds);

 
  if (processedTaskIds.length > 0) {
  const dependentTasks = await this.taskRepository
    .createQueryBuilder('task')
    .where('task.dependsOn IS NOT NULL')
    .andWhere('task.status = :status', { status: 'Pending' })
    .getMany();

  for (const task of dependentTasks) {
    if (!task.dependsOn || task.dependsOn.length === 0) continue;

    
    const dependsArray: number[] = task.dependsOn.map(dep => Number(dep));

  
    const updatedDependsOn = dependsArray.filter(depId => !processedTaskIds.includes(depId));

    console.log(`Task ${task.id} before: ${dependsArray}, after remove: ${updatedDependsOn}`);

    
    task.dependsOn = updatedDependsOn.length > 0 ? updatedDependsOn : null;

    await this.taskRepository.save(task);
  }
}


    return {
      tasks: await Promise.all(
        tasks.map(async (task) => {
          let project;
          if (task.projectId) {
            project = await firstValueFrom(
              this.projectClient.send('project_retrieved', task.projectId)
            );
          }

          return {
            id: task.id,
            title: task.title,
            requiredSkills: task.requiredSkills,
            priority: task.priority,
            status: task.status,
            projectId: task.projectId,
            users: task.users
              ? {
                id: task.users.id,
                username: task.users.userName,
                role: task.users.roles,
              }
              : null,
            project: project
              ? {
                id: project.id,
                name: project.name,
                description: project.description,
              }
              : null,
            dependsOn: task.dependsOn,
          };
        })
      ),
    };

   }catch(error){
    throw new InternalServerErrorException('Failed to assign tasks'+ error.message );
   }


  }



  async manuallyReassignTask(request): Promise<ListTasksResponse> { //: Promise<ListTasksResponse>

    const taskId = request.taskId;

    if (!taskId) {
      throw new Error('Task ID is required for reassignment');
    }
    const emprty = request.empty;

    const task = await this.taskRepository.findOne({ where: { id: taskId }, relations: ['users'] });
    //console.log('Task before reassignment:', task);

    const oldUser = await this.userRepository.findOne({ where: { id: task.users.id } });

    if (!task) {
      throw new Error(`Task with ID ${taskId} not found`);
    }
    if (!oldUser) {
      throw new Error(`User with ID ${task.users.id} not found`);
    }


    if (oldUser && oldUser.currentTask > 0) {
      oldUser.currentTask -= 1;
      await this.userRepository.save(oldUser);
      await this.notificationPublisher.notifyUser(
        oldUser.id,
        `The task: "${task.title} is removed ".`
      );
      //console.log('Old User:', oldUser);
    }

    //task.users= null;
    task.status = 'Pending';
    await this.taskRepository.save(task);
    //console.log('Task after save:', task);

    //const tasks = await this.taskRepository.find({ where: { status: 'Pending', }, relations: ['users'] });

    //   const tasks = await this.taskRepository
    // .createQueryBuilder('task')
    // .leftJoinAndSelect('task.users', 'users')
    // .where('task.status = :status', { status: 'Pending' })
    // .orderBy(
    //   `CASE 
    //      WHEN task.priority = 'High' THEN 1 
    //      WHEN task.priority = 'Medium' THEN 2 
    //      WHEN task.priority = 'Low' THEN 3 
    //      ELSE 4 
    //    END`
    // )
    // .addOrderBy('task.id', 'ASC') 
    // .getMany();
    //console.log('Tasks after reassignment:', tasks);




    const result = await this.assignTasks(emprty);
    // const tasks  = await this.taskRepository.find();

    if (!result) {
      throw new Error(`Tasks not found`);
    }
    // console.log('Tasks after reassignment:', result);



    // let project;
    //   if(tasks.projectId){
    //        project = await firstValueFrom(
    //     this.projectClient.send('project_retrieved', tasks.projectId)
    //   );
    //   }
    // return {
    //   tasks: tasks.map(task => ({
    //     id: task.id,
    //     title: task.title,
    //     requiredSkills: task.requiredSkills,
    //     priority: task.priority,
    //     status: task.status,
    //     projectId: task.projectId,
    //     users: {
    //       id: task.users.id,
    //       username: task.users.userName,
    //       role: task.users.roles,
    //     },
    //   })),
    // };


    //     return {
    //   tasks: await Promise.all(
    //     tasks.map(async (task) => {
    //       let project;
    //       if(task.projectId){
    //            project = await firstValueFrom(
    //         this.projectClient.send('project_retrieved', task.projectId)
    //       );
    //       }

    //       return {
    //         id: task.id,
    //         title: task.title,
    //         requiredSkills: task.requiredSkills,
    //         priority: task.priority,
    //         status: task.status,
    //         projectId: task.projectId,
    //         users: task.users
    //           ? {
    //               id: task.users.id,
    //               username: task.users.userName,
    //               role: task.users.roles,
    //             }
    //           : null,
    //         project: project
    //           ? {
    //               id: project.id,
    //               name: project.name,
    //               description: project.description,
    //             }
    //           : null,
    //       };
    //     })
    //   ),
    // };



    // return {
    //   id: task.id,
    //   title: task.title,
    //   requiredSkills: task.requiredSkills,
    //   priority: task.priority,
    //   status: task.status,
    //   projectId: task.projectId,
    //   users: task.users
    //     ? {
    //         id: task.users.id,
    //         username: task.users.userName,
    //         role: task.users.roles,
    //       }
    //     : null,
    //   project: project
    //     ? {
    //         id: project.id,
    //         name: project.name,
    //         description: project.description,
    //       }
    //     : null,
    // };


    return {
      tasks: await Promise.all(
        result.tasks.map(async (task) => {
          let project;
          if (task.projectId) {
            project = await firstValueFrom(
              this.projectClient.send('project_retrieved', task.projectId)
            );
          }

          return {
            id: task.id,
            title: task.title,
            requiredSkills: task.requiredSkills,
            priority: task.priority,
            status: task.status,
            projectId: task.projectId,
            users: task.users
              ? {
                id: task.users.id,
                username: task.users.username,
                role: task.users.role,
              }
              : null,
            project: project
              ? {
                id: project.id,
                name: project.name,
                description: project.description,
              }
              : null,
            dependsOn: task.dependsOn,
          };
        })
      ),
    };



  }




}
