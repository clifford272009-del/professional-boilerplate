
import Joi from 'joi';

export const createTaskSchema = Joi.object({
  title: Joi.string().trim().min(1).max(150).required(),
  description: Joi.string().allow('', null).optional(),
  priority: Joi.string()
    .valid('LOW', 'MEDIUM', 'HIGH')
    .default('MEDIUM'),
  dueDate: Joi.date().iso().allow(null).optional(),
  assigneeId: Joi.number().integer().positive().allow(null).optional(),
}).unknown(false);

export const updateTaskSchema = Joi.object({
  title: Joi.string().trim().min(1).max(150).optional(),
  description: Joi.string().allow('', null).optional(),
  status: Joi.string()
    .valid('PENDING', 'IN_PROGRESS', 'COMPLETED')
    .optional(),
  priority: Joi.string()
    .valid('LOW', 'MEDIUM', 'HIGH')
    .optional(),
  dueDate: Joi.date().iso().allow(null).optional(),
  assigneeId: Joi.number().integer().positive().allow(null).optional(),
})
  .min(1)
  .unknown(false);
