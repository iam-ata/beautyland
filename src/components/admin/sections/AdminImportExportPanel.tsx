import React from 'react';
import { AdminPanel } from '../AdminPrimitives';
import { AdminImportExportWorkbench } from '../AdminImportExportModal';

export const AdminImportExportPanel: React.FC = () => (
  <AdminPanel
    title="مرکز جامع ایمپورت و اکسپورت (CSV اکسل / JSON)"
    subtitle="درون‌ریزی و برون‌بری محصولات، دسته‌بندی‌ها، مقالات، برندها، کدهای تخفیف، سفارش‌ها و مشتریان با پیش‌نمایش و تشخیص تداخل"
  >
    <AdminImportExportWorkbench />
  </AdminPanel>
);
