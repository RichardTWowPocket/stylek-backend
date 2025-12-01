# Postman Import Guide

This guide explains how to import the StyleK Backend API into Postman.

## OpenAPI Specification File

The OpenAPI 3.0 specification file is located at:
- **File**: `backend/openapi.json`
- **Format**: OpenAPI 3.0 (JSON)

## How to Import into Postman

### Method 1: Direct Import (Recommended)

1. **Open Postman**
   - Launch Postman application

2. **Import the OpenAPI file**
   - Click **Import** button (top left)
   - Select **File** tab
   - Click **Upload Files**
   - Navigate to `backend/openapi.json`
   - Select the file and click **Open**

3. **Configure Import Settings**
   - Postman will show import preview
   - Ensure all endpoints are selected
   - Click **Import** button

4. **Verify Import**
   - A new collection named "StyleK Indonesia API" should appear
   - All endpoints should be organized by tags (Health, Auth, Brands, etc.)

### Method 2: Import from URL (If hosted)

If the OpenAPI spec is hosted online:
1. Click **Import** → **Link** tab
2. Enter the URL to the OpenAPI JSON file
3. Click **Continue** → **Import**

### Method 3: Import from Raw Text

1. Click **Import** → **Raw text** tab
2. Copy the contents of `openapi.json`
3. Paste into the text area
4. Click **Continue** → **Import**

## Post-Import Configuration

### 1. Set Up Environment Variables

Create a Postman environment for easier testing:

**Variables:**
- `base_url`: `http://localhost:4000/api` (or your server URL)
- `token`: (leave empty, will be set after login)

**To create environment:**
1. Click **Environments** (left sidebar)
2. Click **+** to create new environment
3. Name it "StyleK Development"
4. Add variables:
   - Variable: `base_url`, Initial Value: `http://localhost:4000/api`
   - Variable: `token`, Initial Value: (empty)
5. Click **Save**

### 2. Update Collection Variables

1. Right-click on "StyleK Indonesia API" collection
2. Select **Edit**
3. Go to **Variables** tab
4. Add:
   - `base_url`: `http://localhost:4000/api`
   - `token`: (empty)
5. Click **Save**

### 3. Configure Authentication

The collection uses Bearer Token authentication:

1. Right-click on "StyleK Indonesia API" collection
2. Select **Edit**
3. Go to **Authorization** tab
4. Type: **Bearer Token**
5. Token: `{{token}}`
6. Click **Save**

### 4. Test Authentication Flow

1. **Register/Login**
   - Use `POST /auth/register` or `POST /auth/login`
   - Copy the `accessToken` from response

2. **Set Token**
   - Go to collection/environment variables
   - Set `token` variable to the access token value
   - Or use the **Set as variable** feature in Postman response

3. **Test Authenticated Endpoints**
   - Try `GET /auth/me` to verify authentication works

## Server Selection

The OpenAPI spec includes two servers:
- **Development Server**: `http://localhost:4000/api`
- **Production Server**: `https://api.stylek.id/api`

To switch servers in Postman:
1. Click on the collection name
2. Click **Variables** tab
3. Update `base_url` variable
4. Or use Postman's server selector (if available)

## Collection Structure

The imported collection will be organized by tags:

- **Health** - Health check endpoints
- **Auth** - Authentication endpoints
- **Brands** - Brand management endpoints
- **Creators** - Creator management endpoints
- **Campaigns** - Campaign management endpoints
- **Applications** - Campaign application endpoints
- **Tasks** - Creator task endpoints
- **Wallet** - Wallet and transaction endpoints
- **Admin** - Admin panel endpoints
- **Notifications** - Notification endpoints

## Tips for Testing

1. **Use Pre-request Scripts**
   - Add scripts to automatically set tokens
   - Example: Extract token from login response

2. **Use Tests Scripts**
   - Add assertions to verify responses
   - Example: Check status codes, response structure

3. **Create Test Scenarios**
   - Create folders for different test scenarios
   - Example: "Brand Onboarding Flow", "Campaign Creation Flow"

4. **Use Collection Runner**
   - Run entire collection or specific folders
   - Useful for regression testing

## Regenerating OpenAPI Spec

If you make changes to the API and need to regenerate the OpenAPI spec:

```bash
cd backend
npm run openapi:generate
```

This will update `openapi.json` with the latest API changes.

## Troubleshooting

### Import Fails
- Ensure the JSON file is valid
- Check Postman version (should support OpenAPI 3.0)
- Try importing as OpenAPI 2.0 (if available)

### Authentication Not Working
- Verify token variable is set correctly
- Check that Bearer Token is configured in collection
- Ensure token hasn't expired

### Server Connection Issues
- Verify backend server is running
- Check CORS settings if testing from browser
- Verify server URL in environment variables

### Missing Endpoints
- Regenerate OpenAPI spec: `npm run openapi:generate`
- Ensure all controllers have proper Swagger decorators
- Check that endpoints are properly exported

## Additional Resources

- [Postman Documentation](https://learning.postman.com/docs/getting-started/importing-and-exporting/importing-openapi-specifications/)
- [OpenAPI Specification](https://swagger.io/specification/)
- [NestJS Swagger](https://docs.nestjs.com/openapi/introduction)

---

**Last Updated**: 2024-01-01  
**OpenAPI Version**: 3.0.0  
**Postman Compatibility**: Postman v7.0+



