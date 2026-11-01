// Small, hand-maintained geo data for the Discover form's Country/State dropdowns and the City
// autocomplete list. Deliberately not a full world city dataset (that's 15MB+ unpacked via
// packages like country-state-city) - City stays a free-text field with suggestions instead.

export const COUNTRIES = [
  'India', 'United States', 'United Kingdom', 'United Arab Emirates', 'Canada', 'Australia',
  'Singapore', 'Saudi Arabia', 'Qatar', 'Germany', 'France', 'Netherlands', 'South Africa',
  'Nigeria', 'Kenya', 'Malaysia', 'Indonesia', 'Philippines', 'New Zealand', 'Ireland',
  'Switzerland', 'Sweden', 'Other',
]

export const INDIA_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat',
  'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh',
  'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan',
  'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  // Union territories
  'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry',
]

export const MAJOR_INDIAN_CITIES = [
  'Mumbai', 'Navi Mumbai', 'Thane', 'Pune', 'Nashik', 'Nagpur', 'Aurangabad',
  'Delhi', 'New Delhi', 'Gurugram', 'Noida', 'Faridabad', 'Ghaziabad',
  'Bengaluru', 'Mysuru', 'Mangaluru', 'Hubballi',
  'Chennai', 'Coimbatore', 'Madurai', 'Tiruchirappalli',
  'Hyderabad', 'Visakhapatnam', 'Vijayawada',
  'Kolkata', 'Howrah', 'Siliguri',
  'Ahmedabad', 'Surat', 'Vadodara', 'Rajkot',
  'Jaipur', 'Jodhpur', 'Udaipur', 'Kota',
  'Lucknow', 'Kanpur', 'Varanasi', 'Agra', 'Prayagraj',
  'Chandigarh', 'Ludhiana', 'Amritsar',
  'Bhopal', 'Indore', 'Gwalior', 'Jabalpur',
  'Patna', 'Ranchi', 'Bhubaneswar', 'Guwahati', 'Kochi', 'Thiruvananthapuram', 'Goa',
]
