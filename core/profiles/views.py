from django.db import transaction
from rest_framework import viewsets, generics, permissions, status
from rest_framework.response import Response
from rest_framework.decorators import action
from django.shortcuts import get_object_or_404
from .models import User, Profile, Block, AIPageDesign
from .serializers import (
    UserSerializer,
    RegisterSerializer,
    ProfileSerializer,
    BlockSerializer,
    AIDesignPromptSerializer,
    ApplyDesignSerializer,
    AIHTMLPromptSerializer,
    AIPageDesignSerializer,
    AIPageDesignListSerializer,
    ApplyAIHTMLDesignSerializer,
)
from django.contrib.auth import get_user_model
from .services.design_generator import GeminiDesignGenerator, GeminiDesignError
from .services.html_design_generator import GeminiHTMLDesignGenerator, GeminiHTMLDesignError
from google.genai.errors import ClientError

User = get_user_model()

class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    permission_classes = (permissions.AllowAny,)
    serializer_class = RegisterSerializer

class ProfileView(generics.RetrieveUpdateAPIView):
    """
    Dashboard API for managing the current user's profile.
    """
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = ProfileSerializer

    def get_object(self):
        # Always return the authenticated user's profile
        return get_object_or_404(Profile, user=self.request.user)


class AIDesignGenerateView(generics.GenericAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = AIDesignPromptSerializer

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        profile = get_object_or_404(Profile, user=request.user)
        generator = GeminiDesignGenerator()

        try:
            design = generator.generate(profile=profile, prompt=serializer.validated_data['prompt'])
        except GeminiDesignError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        except ClientError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        except Exception:
            return Response({'detail': 'Unable to generate a design right now.'}, status=status.HTTP_502_BAD_GATEWAY)

        return Response(design, status=status.HTTP_200_OK)


class AIDesignApplyView(generics.GenericAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = ApplyDesignSerializer

    @transaction.atomic
    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        profile = get_object_or_404(Profile, user=request.user)
        profile_data = serializer.validated_data['profile']

        profile.title = profile_data.get('title', profile.title)
        profile.bio = profile_data.get('bio', profile.bio)
        profile.avatar_url = profile_data.get('avatar_url') or ''
        profile.theme = profile_data.get('theme', profile.theme)
        profile.save(update_fields=['title', 'bio', 'avatar_url', 'theme'])

        profile.blocks.all().delete()
        new_blocks = []
        for block_data in sorted(serializer.validated_data['blocks'], key=lambda item: item['order']):
            new_blocks.append(Block(
                profile=profile,
                block_type=block_data['block_type'],
                content=block_data['content'],
                order=block_data['order'],
            ))

        Block.objects.bulk_create(new_blocks)

        return Response(ProfileSerializer(profile, context={'request': request}).data, status=status.HTTP_200_OK)


class AIHTMLDesignGenerateView(generics.GenericAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = AIHTMLPromptSerializer

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        profile = get_object_or_404(Profile, user=request.user)
        generator = GeminiHTMLDesignGenerator()

        try:
            generated = generator.generate(profile=profile, prompt=serializer.validated_data['prompt'])
        except GeminiHTMLDesignError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        except ClientError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        except Exception:
            return Response({'detail': 'Unable to generate an AI HTML design right now.'}, status=status.HTTP_502_BAD_GATEWAY)

        design = AIPageDesign.objects.create(
            profile=profile,
            prompt=serializer.validated_data['prompt'],
            summary=generated['summary'],
            html=generated['html'],
            css=generated['css'],
            is_active=False,
        )

        return Response(AIPageDesignSerializer(design).data, status=status.HTTP_201_CREATED)


class AIHTMLDesignListView(generics.ListAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = AIPageDesignListSerializer

    def get_queryset(self):
        profile = get_object_or_404(Profile, user=self.request.user)
        return AIPageDesign.objects.filter(profile=profile)


class AIHTMLDesignApplyView(generics.GenericAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = ApplyAIHTMLDesignSerializer

    @transaction.atomic
    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        profile = get_object_or_404(Profile, user=request.user)
        design = get_object_or_404(AIPageDesign, id=serializer.validated_data['design_id'], profile=profile)

        AIPageDesign.objects.filter(profile=profile, is_active=True).update(is_active=False)
        design.is_active = True
        design.save(update_fields=['is_active', 'updated_at'])

        profile.render_mode = 'ai_html'
        profile.save(update_fields=['render_mode'])

        return Response(ProfileSerializer(profile, context={'request': request}).data, status=status.HTTP_200_OK)


class AIHTMLUseTraditionalView(generics.GenericAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, *args, **kwargs):
        profile = get_object_or_404(Profile, user=request.user)
        profile.render_mode = 'traditional'
        profile.save(update_fields=['render_mode'])
        return Response(ProfileSerializer(profile, context={'request': request}).data, status=status.HTTP_200_OK)


class PublicProfileView(generics.RetrieveAPIView):
    """
    Public API for fetching a user's profile by their username.
    """
    permission_classes = [permissions.AllowAny]
    serializer_class = ProfileSerializer
    lookup_field = 'username'

    def get_object(self):
        username = self.kwargs.get('username')
        user = get_object_or_404(User, username=username)
        return get_object_or_404(Profile, user=user)


class BlockViewSet(viewsets.ModelViewSet):
    """
    Dashboard API for managing the current user's blocks.
    """
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = BlockSerializer

    def get_queryset(self):
        return Block.objects.filter(profile__user=self.request.user)

    def perform_create(self, serializer):
        profile = get_object_or_404(Profile, user=self.request.user)
        # Assign the new block to the user's profile
        serializer.save(profile=profile)

    @action(detail=False, methods=['post'])
    def reorder(self, request):
        """
        Expects a list of block IDs in the new order:
        [{"id": 1, "order": 0}, {"id": 2, "order": 1}]
        """
        blocks_data = request.data
        if not isinstance(blocks_data, list):
            return Response({"error": "Expected a list of block data."}, status=status.HTTP_400_BAD_REQUEST)
        
        profile = get_object_or_404(Profile, user=self.request.user)
        for item in blocks_data:
            block_id = item.get('id')
            new_order = item.get('order')
            if block_id is not None and new_order is not None:
                Block.objects.filter(id=block_id, profile=profile).update(order=new_order)
                
        return Response({"status": "reordered"}, status=status.HTTP_200_OK)
