"use client";
import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { 
  gameConfigurationAPI, 
  templateAPI, 
  CreateGameConfigurationPayload, 
  GameTemplate, 
  handleAPIError 
} from "../../../../lib/api";
import { PlusIcon, ChevronLeftIcon } from "../../../../icons";
import { getImageUrl } from "../../../../utils/imageUtils";

const CreateGameConfiguration: React.FC = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const templateIdParam = searchParams.get("template_id");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingTemplates, setIsLoadingTemplates] = useState(false);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [successMessage, setSuccessMessage] = useState('');
  const [templates, setTemplates] = useState<GameTemplate[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<GameTemplate | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  
  const [formData, setFormData] = useState<CreateGameConfigurationPayload>({
    name: "",
    template_id: 0,
  });

  // Fetch templates on component mount
  useEffect(() => {
    const fetchTemplates = async () => {
      try {
        setIsLoadingTemplates(true);
        const templatesData = await templateAPI.listTemplates();
        setTemplates(templatesData);
        
        // If template_id is provided in URL, pre-select it
        if (templateIdParam) {
          const templateId = parseInt(templateIdParam);
          const template = templatesData.find(t => t.id === templateId);
          if (template) {
            setSelectedTemplate(template);
            setFormData(prev => ({
              ...prev,
              template_id: templateId,
              name: `${template.name} Configuration`
            }));
          }
        }
      } catch (error) {
        setErrors({
          general: handleAPIError(error)
        });
      } finally {
        setIsLoadingTemplates(false);
      }
    };

    fetchTemplates();
  }, [templateIdParam]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    
    if (name === 'template_id') {
      const templateId = parseInt(value);
      const template = templates.find(t => t.id === templateId);
      setSelectedTemplate(template || null);
      setFormData(prev => ({
        ...prev,
        [name]: templateId
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
    
    // Clear error for this field
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const validateForm = (): boolean => {
    const newErrors: { [key: string]: string } = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Configuration name is required';
    }

    if (!formData.template_id || formData.template_id === 0) {
      newErrors.template_id = 'Please select a template';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    setErrors({});
    setSuccessMessage('');

    try {
      // Create the configuration
      const newConfiguration = await gameConfigurationAPI.createConfiguration(formData);
      
      // Upload image if provided
      if (imageFile) {
        await gameConfigurationAPI.uploadConfigurationImage(newConfiguration.id, imageFile);
      }
      
      setSuccessMessage(`Game configuration "${newConfiguration.name}" created successfully!`);
      
      // Reset form
      setFormData({
        name: "",
        template_id: 0,
      });
      setSelectedTemplate(null);
      setImageFile(null);
      setImagePreview('');

      // Redirect to configurations list after a delay
      setTimeout(() => {
        router.push("/game-configurations");
      }, 2000);
      
    } catch (error) {
      setErrors({ 
        general: handleAPIError(error)
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => router.back()}
            className="inline-flex items-center text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-4"
          >
            <ChevronLeftIcon className="w-5 h-5 mr-1" />
            Back
          </button>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Create Game Configuration
          </h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            Create a reusable game configuration from a template
          </p>
        </div>

        {/* Success Message */}
        {successMessage && (
          <div className="mb-6 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
            <p className="text-green-600 dark:text-green-400">{successMessage}</p>
          </div>
        )}

        {/* Error Message */}
        {errors.general && (
          <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
            <p className="text-red-600 dark:text-red-400">{errors.general}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="bg-white dark:bg-gray-800 shadow-sm rounded-lg p-6">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">
              Configuration Details
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Configuration Name */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Configuration Name *
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="Enter configuration name"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                />
                {errors.name && (
                  <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.name}</p>
                )}
              </div>

              {/* Template Selection */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Game Template *
                </label>
                {isLoadingTemplates ? (
                  <div className="flex items-center justify-center py-4">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-orange-500"></div>
                    <span className="ml-2 text-gray-600 dark:text-gray-400">Loading templates...</span>
                  </div>
                ) : (
                  <select
                    name="template_id"
                    value={formData.template_id}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                  >
                    <option value={0}>Select a template</option>
                    {templates.map((template) => (
                      <option key={template.id} value={template.id}>
                        {template.name} - {template.game_type} (GH₵{template.ticket_price})
                      </option>
                    ))}
                  </select>
                )}
                {errors.template_id && (
                  <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.template_id}</p>
                )}
              </div>

              {/* Image Upload */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Configuration Image
                </label>
                <div className="flex items-center space-x-4">
                  <div className="flex-1">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageChange}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                    />
                  </div>
                  {(imagePreview || selectedTemplate?.image_url) && (
                    <div className="w-20 h-20 rounded-lg overflow-hidden border border-gray-300 dark:border-gray-600">
                      <Image
                        src={imagePreview || getImageUrl(selectedTemplate?.image_url)}
                        alt="Preview"
                        width={80}
                        height={80}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                </div>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Upload an image for this configuration (optional). If not provided, the template image will be used.
                </p>
              </div>
            </div>
          </div>

          {/* Template Preview */}
          {selectedTemplate && (
            <div className="bg-white dark:bg-gray-800 shadow-sm rounded-lg p-6">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">
                Template Preview
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="font-medium text-gray-900 dark:text-white mb-4">
                    {selectedTemplate.name}
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400 mb-4">
                    {selectedTemplate.description}
                  </p>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-400">Game Type:</span>
                      <span className="text-gray-900 dark:text-white capitalize">
                        {selectedTemplate.game_type}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-400">Ticket Price:</span>
                      <span className="text-gray-900 dark:text-white">
                        GH₵{selectedTemplate.ticket_price}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-400">Numbers to Draw:</span>
                      <span className="text-gray-900 dark:text-white">
                        {selectedTemplate.winning_numbers_count}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-400">Number Range:</span>
                      <span className="text-gray-900 dark:text-white">
                        1-{selectedTemplate.number_range}
                      </span>
                    </div>
                  </div>
                </div>
                
                {selectedTemplate.image_url && (
                  <div className="flex justify-center">
                    <div className="w-48 h-32 rounded-lg overflow-hidden border border-gray-300 dark:border-gray-600">
                      <Image
                        src={getImageUrl(selectedTemplate.image_url)}
                        alt={selectedTemplate.name}
                        width={192}
                        height={128}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Payout Structure */}
              <div className="mt-6">
                <h4 className="font-medium text-gray-900 dark:text-white mb-3">
                  Payout Structure
                </h4>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {Object.entries(selectedTemplate.payout_structure).map(([betType, payout]) => (
                    <div
                      key={betType}
                      className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg"
                    >
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        {betType.replace('_', ' ').toUpperCase()}
                      </div>
                      <div className="text-sm text-gray-600 dark:text-gray-400">
                        {payout.payout_multiplier}x
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Submit Button */}
          <div className="flex justify-end space-x-4">
            <button
              type="button"
              onClick={() => router.back()}
              className="px-6 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2 bg-orange-600 hover:bg-orange-700 disabled:bg-orange-400 text-white font-medium rounded-lg transition-colors duration-200 flex items-center"
            >
              {isSubmitting ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Creating...
                </>
              ) : (
                <>
                  <PlusIcon className="w-4 h-4 mr-2" />
                  Create Configuration
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateGameConfiguration;
