import { api } from "./api";

export interface VitalPayload {
  patientId: number | string;
  prescriptionId: number | string;
  temperature?: number;
  pulse?: number;
  heartRate?: number;
  respiratoryRate?: number;
  spo2?: number;
  bloodPressure?: number;
  bloodPressureSystolic?: number;
  bloodPressureDiastolic?: number;
  height?: number;
  weight?: number;
  bmi?: number;
  waist?: number;
  bsa?: number;
  notes?: string;
}

export interface VitalResponse {
  success: boolean;
  message: string;
  data?: any;
}

export interface VitalsListResponse {
  success: boolean;
  data: VitalRecord[];
  message?: string;
}

export interface VitalRecord {
  id: number;
  patientId: number;
  prescriptionId: number;
  temperature?: number;
  pulse?: number;
  heartRate?: number;
  respiratoryRate?: number;
  spo2?: number;
  bloodPressure?: number;
  bloodPressureSystolic?: number;
  bloodPressureDiastolic?: number;
  height?: number;
  weight?: number;
  bmi?: number;
  waist?: number;
  bsa?: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  doctorName?: string;
  doctorSpecialization?: string;
  department?: string;
  patientName?: string;
}

export const vitalsApi = api.injectEndpoints({
  endpoints: (builder) => ({

getVitalsByPatientId: builder.query<
  VitalsListResponse,
  {
    patientId: string | number;
    prescriptionId?: string | number;
    date?: string;
    page?: number;
    limit?: number;
  }
>({
  query: ({ patientId, prescriptionId, date, page, limit }) => {
    const params = new URLSearchParams();

    params.append("patientId", String(patientId));

    if (prescriptionId) {
      params.append("prescriptionId", String(prescriptionId));
    }

    if (date) {
      params.append("date", date);
    }

    if (page) params.append("page", String(page));
    if (limit) params.append("limit", String(limit));

    return {
      url: `/vitals?${params.toString()}`,
      method: "GET",
    };
  },
  providesTags: ["Vitals"],
}),

getVitals: builder.query<
  VitalsListResponse,
  {
    patientId: string | number;
    prescriptionId?: string | number;
    date?: string;
    page?: number;
    limit?: number;
  }
>({
  query: (params) => {
    const queryParams = new URLSearchParams();

    queryParams.append("patientId", String(params.patientId));

    if (params.prescriptionId) {
      queryParams.append("prescriptionId", String(params.prescriptionId));
    }

    if (params.date) {
      queryParams.append("date", params.date);
    }

    if (params.page) {
      queryParams.append("page", String(params.page));
    }

    if (params.limit) {
      queryParams.append("limit", String(params.limit));
    }

    return {
      url: `/vitals?${queryParams.toString()}`,
      method: "GET",
    };
  },
  providesTags: ["Vitals"],
}),

    getVitalById: builder.query<VitalResponse, string | number>({
      query: (id) => ({
        url: `/vitals/${id}`,
        method: "GET",
      }),
      providesTags: (result, error, id) => [
        { type: "Vitals", id },
      ],
    }),

    // ✅ SIMPLIFIED: pass payload directly
    createVital: builder.mutation<VitalResponse, VitalPayload>({
      query: (data) => ({
        url: "/vitals",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Vitals"],
    }),

    // ✅ UPDATED: invalidate both individual ID AND list
    updateVital: builder.mutation<
      VitalResponse,
      {
        id: string | number;
        data: Partial<VitalPayload>;
      }
    >({
      query: ({ id, data }) => ({
        url: `/vitals/${id}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: "Vitals", id },
        "Vitals",
      ],
    }),

    deleteVital: builder.mutation<
      VitalResponse,
      string | number
    >({
      query: (id) => ({
        url: `/vitals/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Vitals"],
    }),
  }),
});

export const {
  useGetVitalsByPatientIdQuery,
  useGetVitalsQuery,
  useGetVitalByIdQuery,
  useCreateVitalMutation,
  useUpdateVitalMutation,
  useDeleteVitalMutation,
} = vitalsApi;