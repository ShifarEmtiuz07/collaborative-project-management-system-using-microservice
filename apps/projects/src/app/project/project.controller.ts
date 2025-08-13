import { Controller, } from '@nestjs/common';
import { ProjectService } from './project.service';

import { CreateProjectRequest, ProjectRequest, ProjectResponse, ProjectServiceController, ProjectServiceControllerMethods } from 'types/proto/project';

import { GrpcMethod, MessagePattern, Payload } from '@nestjs/microservices';


@Controller()
@ProjectServiceControllerMethods()

export class ProjectController implements ProjectServiceController {
  constructor(private readonly projectService: ProjectService) {}


  async create(request: CreateProjectRequest): Promise<ProjectResponse>  {
    return this.projectService.create(request);
  }

 
  async getProject(request: ProjectRequest): Promise<ProjectResponse> {
    const project = await this.projectService.findOne(request);
    return{
      projectId:project.id,
      name:project.name,
      description:project.description,


    }
  }

  @MessagePattern("project_retrieved")
  async findProject(@Payload() id:number) {
    //console.log("Received project retrieval request for ID:", id);
    return await this.projectService.findProject(id)

  }



}
