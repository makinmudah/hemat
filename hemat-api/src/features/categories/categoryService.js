'use strict';
const { Category } = require('../../models');
const AppError = require('../../shared/errors/AppError');

exports.findAll = async (userId) => {
  const categories = await Category.findAll({
    where: { userId },
    attributes: ['id', 'name', 'type', 'budget'],
    order: [['createdAt', 'ASC']],
  });
  return categories.map(toDTO);
};

exports.create = async (userId, { name, type, budget }) => {
  const category = await Category.create({
    userId,
    name: name.trim(),
    type,
    budget: budget !== undefined && budget !== null ? parseFloat(budget) : null,
  });
  return toDTO(category);
};

exports.update = async (userId, categoryId, data) => {
  const category = await Category.findOne({
    where: { id: categoryId, userId },
  });
  if (!category) throw new AppError('Category not found', 404);

  const { name, type, budget } = data;
  if (name !== undefined) category.name = name.trim();
  if (type !== undefined) category.type = type;
  if (Object.prototype.hasOwnProperty.call(data, 'budget')) {
    category.budget = budget !== null ? parseFloat(budget) : null;
  }

  await category.save();
  return toDTO(category);
};

exports.remove = async (userId, categoryId) => {
  const category = await Category.findOne({
    where: { id: categoryId, userId },
  });
  if (!category) throw new AppError('Category not found', 404);
  await category.destroy();
};

function toDTO(category) {
  return {
    id: category.id,
    name: category.name,
    type: category.type,
    budget: category.budget !== null ? parseFloat(category.budget) : null,
  };
}
