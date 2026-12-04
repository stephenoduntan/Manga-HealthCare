import { IsArray, IsBoolean, IsDateString, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';

export class UpdateIntakeDto {
  @IsOptional()
  @IsString()
  full_name?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsDateString()
  date_of_birth?: string;

  @IsOptional()
  @IsString()
  biological_sex?: string;

  @IsOptional()
  @IsString()
  marital_status?: string;

  @IsOptional()
  @IsString()
  occupation?: string;

  @IsOptional()
  @IsString()
  blood_group?: string;

  @IsOptional()
  @IsString()
  genotype?: string;

  @IsOptional()
  @IsNumber()
  @Min(30)
  @Max(260)
  height_cm?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(400)
  weight_kg?: number;

  @IsOptional()
  @IsString()
  residential_state?: string;

  @IsOptional()
  @IsString()
  residential_city?: string;

  @IsOptional()
  @IsArray()
  preferred_languages?: string[];

  @IsOptional()
  @IsBoolean()
  no_known_allergies?: boolean;

  @IsOptional()
  drug_allergies?: any;

  @IsOptional()
  food_allergies?: any;

  @IsOptional()
  environmental_allergies?: any;

  @IsOptional()
  allergies?: any;

  @IsOptional()
  @IsString()
  other_allergy?: string;

  @IsOptional()
  existing_conditions?: any;

  @IsOptional()
  chronic_conditions?: any;

  @IsOptional()
  @IsString()
  other_condition?: string;

  @IsOptional()
  current_medications?: any;

  @IsOptional()
  past_surgeries?: any;

  @IsOptional()
  emergency_contact?: any;
}
