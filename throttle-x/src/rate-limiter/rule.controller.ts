import { Body, Controller, Delete, Param, Patch, Post } from "@nestjs/common"
import { RuleService } from "./rule.service"
import { CreateRuleDto } from "./dto/create-rule.dto";
import { UpdateRuleDto } from "./dto/update-rule.dto";

@Controller('rules')
export class RuleController {
    constructor(
        private readonly ruleService:
            RuleService,
    ) { }
    @Post()
    async create(
        @Body()
        dto: CreateRuleDto,
    ) {
        return this.ruleService.create(
            dto,
        );
    }

    @Patch(':resource')
    async update(
        @Param('resource')
        resource: string,

        @Body()
        dto: UpdateRuleDto,
    ) {
        return this.ruleService.update(
            resource,
            dto,
        );
    }

    @Delete(':resource')
    async delete(
        @Param('resource')
        resource: string,
    ) {
        return this.ruleService.delete(
            resource
        );
    }

}
