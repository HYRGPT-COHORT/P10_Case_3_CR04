export interface Project {
	projectId?: number;
	projectName?: string;
	projectOwner?: number;   // backend field name
	ownerId?: number;        // alias kept for compatibility
	startDate?: string;
	endDate?: string;
	description?: string;
}
