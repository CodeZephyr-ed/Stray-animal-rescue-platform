import { Routes } from '@angular/router';
import { Landing } from './landing/landing';
import { SigninComponent } from './auth/signin/signin';
import { RegisterComponent } from './auth/register/register';

// 1. Import the new dashboard components and the AuthGuard
// NOTE: Please verify these paths match your folder structure.
import { AdminDashboard } from './components/Admin/admin-dashboard/admin-dashboard';
import { VolunteerDashboardComponent } from './components/Volunteer/volunteer-dashboard/volunteer-dashboard';
import { UserDashboardComponent } from './components/User/user-dashboard/user-dashboard';
import { UserLayoutComponent } from './components/User/user-layout/user-layout';
import { HistoryComponent } from './components/User/history/history';
import { ReportCaseComponent } from './components/User/report-case/report-case';
import { AuthGuard } from './services/auth-guard';
import { VolunteerLayoutComponent } from './components/Volunteer/volunteer-layout/volunteer-layout';
import { VolunteerHistoryComponent } from './components/Volunteer/volunteer-history/volunteer-history';

export const routes: Routes = [
    // Your existing routes
    { path: 'landing', component: Landing },
    { path: 'signin/:role', component: SigninComponent },
    { path: 'signin', component: SigninComponent },
    { path: 'register/:role', component: RegisterComponent },
    { path: 'register', component: RegisterComponent },

    // 2. Add the new protected dashboard routes
    {
        path: 'admin/dashboard',
        component: AdminDashboard,
        canActivate: [AuthGuard] // This route is now protected
    },
    {
        path: 'volunteer',
        component: VolunteerLayoutComponent,
        canActivate: [AuthGuard],
        children: [
            { path: 'dashboard', component: VolunteerDashboardComponent },
            { path: 'history', component: VolunteerHistoryComponent },
            { path: '', redirectTo: 'dashboard', pathMatch: 'full' }
        ]
    },
    {
        path: 'user', // Base path for all user-related pages
        component: UserLayoutComponent,
        canActivate: [AuthGuard],
        children: [
            { path: 'dashboard', component: UserDashboardComponent },
            { path: 'report-case', component: ReportCaseComponent },
            { path: 'history', component: HistoryComponent },
            // Redirect /user to /user/dashboard by default
            { path: '', redirectTo: 'dashboard', pathMatch: 'full' }
        ]
    },

    // Your default redirect should be the last route
    { path: '', redirectTo: '/landing', pathMatch: 'full' },

    // It's also good practice to have a wildcard route to catch any typos or undefined URLs
    { path: '**', redirectTo: '/landing' }
];